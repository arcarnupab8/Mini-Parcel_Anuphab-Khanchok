import json
import logging
from typing import Any
from uuid import UUID

from redis.asyncio import Redis, from_url
from redis.exceptions import RedisError

logger = logging.getLogger(__name__)


def create_redis_client(redis_url: str) -> Redis:
    return from_url(redis_url, decode_responses=True)


class ParcelCache:
    TTL_SECONDS = 300

    def __init__(self, client: Redis) -> None:
        self.client = client

    @staticmethod
    def key(parcel_id: UUID) -> str:
        return f"parcel:{parcel_id}"

    async def get(self, parcel_id: UUID) -> dict[str, Any] | None:
        key = self.key(parcel_id)
        try:
            value = await self.client.get(key)
            if value is None:
                logger.info("CACHE MISS %s", key)
                return None
            payload = json.loads(value)
            if not isinstance(payload, dict):
                logger.error("REDIS ERROR while reading %s: cached value is not an object", key)
                return None
            logger.info("CACHE HIT %s", key)
            return payload
        except (RedisError, json.JSONDecodeError, UnicodeDecodeError) as exc:
            logger.error("REDIS ERROR while reading %s: %s", key, exc)
            return None

    async def set(self, parcel_id: UUID, payload: dict[str, Any]) -> None:
        key = self.key(parcel_id)
        try:
            await self.client.set(key, json.dumps(payload, default=str), ex=self.TTL_SECONDS)
            logger.info("CACHE SET %s", key)
        except RedisError as exc:
            logger.error("REDIS ERROR while writing %s: %s", key, exc)

    async def invalidate(self, parcel_id: UUID) -> None:
        key = self.key(parcel_id)
        try:
            await self.client.delete(key)
            logger.info("CACHE INVALIDATION %s", key)
        except RedisError as exc:
            logger.error("REDIS ERROR while invalidating %s: %s", key, exc)
