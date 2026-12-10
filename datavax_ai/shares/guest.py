"""Guest sharing rules: readable links, short lifetime, hard limits."""

from __future__ import annotations

import hashlib
import secrets
from datetime import timedelta

from django.utils import timezone

from core.wordlists import ADJECTIVES_A, ADJECTIVES_B, NOUNS

GUEST_TTL = timedelta(minutes=7, seconds=30)
GUEST_MAX_ACTIVE = 3
GUEST_MAX_BYTES = 25 * 1024 * 1024
GUEST_COOKIE = "dv_guest_id"

def client_ip(request) -> str:
    forwarded = (request.META.get("HTTP_X_FORWARDED_FOR") or "").split(",")[0].strip()
    return forwarded or request.META.get("REMOTE_ADDR") or "0.0.0.0"


def guest_identity(request) -> str:
    """Stable fingerprint: survives cookie clearing, reloads and incognito."""
    raw = "|".join(
        [
            client_ip(request),
            request.META.get("HTTP_USER_AGENT", "")[:200],
            request.META.get("HTTP_ACCEPT_LANGUAGE", "")[:60],
        ]
    )
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:40]


def make_slug() -> str:
    """Two adjectives and a noun from three separate banks, hyphen-joined."""
    from shares.models import Share

    for _ in range(60):
        slug = "-".join(
            [
                secrets.choice(ADJECTIVES_A),
                secrets.choice(ADJECTIVES_B),
                secrets.choice(NOUNS),
            ]
        )
        if not Share.objects.filter(slug=slug).exists():
            return slug
    raise RuntimeError("Не удалось подобрать свободную ссылку")


def active_guest_shares(identity: str):
    from shares.models import Share

    return Share.objects.filter(
        guest_identity=identity,
        expire_date__gt=timezone.now(),
    )


def guest_quota_left(request) -> int:
    return max(0, GUEST_MAX_ACTIVE - active_guest_shares(guest_identity(request)).count())


def guest_expiration():
    return timezone.now() + GUEST_TTL
