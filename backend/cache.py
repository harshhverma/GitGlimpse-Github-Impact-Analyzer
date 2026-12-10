import time
from typing import Generic, TypeVar

T = TypeVar("T")


class TTLCache(Generic[T]):
    """Simple in-memory TTL cache keyed by normalized string."""

    def __init__(self, ttl_seconds: int = 900) -> None:
        self.ttl_seconds = ttl_seconds
        self._store: dict[str, tuple[float, T]] = {}

    def _purge_expired(self, now: float) -> None:
        expired = [k for k, (expires_at, _) in self._store.items() if expires_at <= now]
        for key in expired:
            del self._store[key]

    def get(self, key: str) -> T | None:
        now = time.monotonic()
        entry = self._store.get(key)
        if entry is None:
            return None
        expires_at, value = entry
        if expires_at <= now:
            del self._store[key]
            return None
        return value

    def set(self, key: str, value: T) -> None:
        now = time.monotonic()
        self._purge_expired(now)
        self._store[key] = (now + self.ttl_seconds, value)

    def clear(self) -> None:
        self._store.clear()

    def size(self) -> int:
        self._purge_expired(time.monotonic())
        return len(self._store)
