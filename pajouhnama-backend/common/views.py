import os

from django.db import connection
from drf_spectacular.utils import OpenApiTypes, extend_schema
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView


class HealthView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT, tags=["health"])
    def get(self, request):
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
                cursor.fetchone()
        except Exception:
            return Response({"status": "error", "database": "unavailable"}, status=503)
        payload = {"status": "ok", "database": connection.vendor}
        if request.query_params.get("deep") in {"1", "true", "yes"}:
            payload["redis"] = self._redis_status()
        return Response(payload)

    @staticmethod
    def _redis_status() -> str:
        broker = os.getenv("CELERY_BROKER_URL", "")
        if not broker:
            return "not_configured"
        try:
            import redis

            client = redis.Redis.from_url(broker, socket_connect_timeout=1, socket_timeout=1)
            client.ping()
            return "ok"
        except Exception:
            return "unavailable"
