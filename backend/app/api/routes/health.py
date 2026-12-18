import logging

from fastapi import APIRouter, HTTPException, Request, status
from redis.asyncio import Redis
from redis.exceptions import RedisError
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.db.session import engine

logger = logging.getLogger(__name__)
router = APIRouter(tags=["health"])


@router.get(
    "/health",
    summary="ตรวจสอบสถานะบริการ",
    description="ตรวจสอบว่า FastAPI process ทำงานอยู่",
)
async def health() -> dict[str, str]:
    return {"status": "ok"}

@router.get(
    "/health/db",
    summary="ตรวจสอบ PostgreSQL",
    description="ส่งคำสั่ง SELECT 1 ไปยัง PostgreSQL และคืน 503 หากฐานข้อมูลไม่พร้อมใช้งาน",
)
async def database_health() -> dict[str, str]:
    try:
        async with engine.connect() as connection:
            await connection.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        logger.exception("PostgreSQL health check failed")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"status": "unavailable", "dependency": "database"},
        ) from exc
    return {"status": "ok", "database": "available"}


@router.get(
    "/health/redis",
    summary="ตรวจสอบ Redis",
    description="ส่งคำสั่ง PING ไปยัง Redis และคืน 503 หาก Redis ไม่พร้อมใช้งาน",
)
async def redis_health(request: Request) -> dict[str, str]:
    client: Redis = request.app.state.redis
    try:
        await client.ping()
    except RedisError as exc:
        logger.exception("Redis health check failed")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"status": "unavailable", "dependency": "redis"},
        ) from exc
    return {"status": "ok", "redis": "available"}
