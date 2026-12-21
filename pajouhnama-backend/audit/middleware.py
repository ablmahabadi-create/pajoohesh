"""Request audit middleware.

Attaches a request id and records auditable (mutating or authentication) requests.
The middleware is defensive: it never raises into the request/response cycle and
does not store request bodies or secrets.
"""

import uuid

from .models import AuditLog

AUDIT_METHODS = {"POST", "PUT", "PATCH", "DELETE"}
SKIP_PREFIXES = ("/admin/jsi18n", "/static/", "/media/", "/health/")


class AuditLogMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request_id = request.headers.get("X-Request-ID") or uuid.uuid4().hex
        request.request_id = request_id
        response = self.get_response(request)
        try:
            self._record(request, response)
        except Exception:  # pragma: no cover - audit must never break a request
            pass
        response["X-Request-ID"] = request_id
        return response

    def _record(self, request, response):
        path = request.path or ""
        if any(path.startswith(prefix) for prefix in SKIP_PREFIXES):
            return
        if request.method not in AUDIT_METHODS:
            return
        resolver_match = getattr(request, "resolver_match", None)
        view_name = getattr(resolver_match, "view_name", "") or ""
        user = getattr(request, "user", None)
        actor = user if getattr(user, "is_authenticated", False) else None
        AuditLog.objects.create(
            actor=actor,
            action=request.method,
            target_type=view_name,
            method=request.method,
            path=path[:500],
            status_code=getattr(response, "status_code", None),
            request_id=getattr(request, "request_id", ""),
            ip_address=self._client_ip(request),
            user_agent=request.META.get("HTTP_USER_AGENT", "")[:300],
            metadata={"query": request.META.get("QUERY_STRING", "")[:300]},
        )

    @staticmethod
    def _client_ip(request):
        forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
        if forwarded:
            return forwarded.split(",")[0].strip()
        return request.META.get("REMOTE_ADDR")
