import os

import pytest
from httpx import ASGITransport, AsyncClient
from redis.asyncio import Redis, from_url
from sqlalchemy import text

from app.core.config import settings
from app.db.session import engine
from app.main import app

pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(
        os.getenv("RUN_INFRASTRUCTURE_TESTS") != "1",
        reason="Set RUN_INFRASTRUCTURE_TESTS=1 to connect to local services",
    ),
]


async def test_postgresql_connection() -> None:
    try:
        async with engine.connect() as connection:
            result = await connection.execute(text("SELECT 1"))

        assert result.scalar_one() == 1
    finally:
        await engine.dispose()


async def test_redis_connection() -> None:
    client: Redis = from_url(settings.redis_url)
    try:
        assert await client.ping()
    finally:
        await client.aclose()


async def test_dependency_health_endpoints() -> None:
    async with app.router.lifespan_context(app):
        async with AsyncClient(
            transport=ASGITransport(app=app),
            base_url="http://test",
        ) as client:
            database_response = await client.get("/health/db")
            redis_response = await client.get("/health/redis")

    assert database_response.status_code == 200
    assert database_response.json() == {"status": "ok", "database": "available"}
    assert redis_response.status_code == 200
    assert redis_response.json() == {"status": "ok", "redis": "available"}
