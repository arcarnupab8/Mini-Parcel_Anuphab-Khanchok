from unittest.mock import AsyncMock
from uuid import uuid4

import pytest
from redis.exceptions import RedisError

from app.cache.redis import ParcelCache


@pytest.mark.asyncio
async def test_cache_miss_returns_none() -> None:
    client = AsyncMock()
    client.get.return_value = None
    assert await ParcelCache(client).get(uuid4()) is None
    client.get.assert_awaited()


@pytest.mark.asyncio
async def test_cache_hit_returns_json() -> None:
    payload = '{"tracking_number":"FKD202600001"}'
    client = AsyncMock()
    client.get.return_value = payload
    result = await ParcelCache(client).get(uuid4())
    assert result["tracking_number"] == "FKD202600001"


@pytest.mark.asyncio
async def test_cache_set_and_invalidation() -> None:
    parcel_id = uuid4()
    client = AsyncMock()
    cache = ParcelCache(client)
    await cache.set(parcel_id, {"tracking_number": "FKD202600001"})
    await cache.invalidate(parcel_id)
    client.set.assert_awaited()
    client.delete.assert_awaited_once_with(f"parcel:{parcel_id}")


@pytest.mark.asyncio
async def test_redis_unavailable_falls_back() -> None:
    client = AsyncMock()
    client.get.side_effect = RedisError("Redis unavailable")
    assert await ParcelCache(client).get(uuid4()) is None


@pytest.mark.asyncio
async def test_invalid_cached_json_falls_back() -> None:
    client = AsyncMock()
    client.get.return_value = "{invalid json"
    assert await ParcelCache(client).get(uuid4()) is None


@pytest.mark.asyncio
async def test_non_object_cached_json_falls_back() -> None:
    client = AsyncMock()
    client.get.return_value = "[]"
    assert await ParcelCache(client).get(uuid4()) is None
