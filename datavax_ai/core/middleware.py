"""Lightweight flood guard: parks loud clients on the Woops page."""

from __future__ import annotations

from django.core.cache import cache
from django.shortcuts import redirect
from django.utils import timezone

LIMIT_PER_MINUTE = 600
SKIP_PREFIXES = ("/static/", "/media/", "/woops/", "/favicon")


class FloodGuardMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        path = request.path_info
        if not path.startswith(SKIP_PREFIXES):
            ip = (
                (request.META.get("HTTP_X_FORWARDED_FOR") or "").split(",")[0].strip()
                or request.META.get("REMOTE_ADDR")
                or "0.0.0.0"
            )
            minute = int(timezone.now().timestamp() // 60)
            key = f"flood:{minute}:{ip}"
            try:
                hits = cache.incr(key)
            except ValueError:
                cache.set(key, 1, timeout=120)
                hits = 1
            if hits > LIMIT_PER_MINUTE:
                return redirect("/woops/")
        return self.get_response(request)
