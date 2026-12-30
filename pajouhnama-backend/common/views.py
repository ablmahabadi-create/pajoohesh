def health(request):
    """Health check endpoint."""
    import os
    from django.db import connection
    from django.http import JsonResponse
    
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
    except Exception:
        return JsonResponse({"status": "error", "database": "unavailable"}, status=503)
    
    payload = {"status": "ok", "database": connection.vendor}
    if os.getenv("HEALTH_DEEP", "0") == "1" or request.GET.get("deep") in {"1", "true", "yes"}:
        broker = os.getenv("CELERY_BROKER_URL", "")
        if not broker:
            payload["redis"] = "not_configured"
        else:
            try:
                import redis
                redis.Redis.from_url(broker, socket_connect_timeout=1, socket_timeout=1).ping()
                payload["redis"] = "ok"
            except Exception:
                payload["redis"] = "unavailable"
    return JsonResponse(payload)
