import logging
from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.health import router as health_router
from app.api.routes.parcel_routes import router as parcel_router
from app.cache.redis import create_redis_client
from app.core.config import settings
from app.db.session import engine

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(application: FastAPI) -> AsyncIterator[None]:
    redis_client = create_redis_client(settings.redis_url)
    application.state.redis = redis_client
    try:
        yield
    finally:
        try:
            await redis_client.aclose()
        finally:
            await engine.dispose()


app = FastAPI(
    title="Parcel Tracking System API",
    version="1.0.0",
    debug=settings.debug,
    description=(
        "API ภาษาไทยสำหรับสร้างและจัดการพัสดุ แสดงรายการพร้อมการแบ่งหน้าและกรองสถานะ "
        "ดูรายละเอียดพัสดุ และเปลี่ยนสถานะตามกฎการส่งของที่ระบบกำหนด "
        "ไม่มีการยืนยันตัวตนหรือสิทธิ์การเข้าถึงในเวอร์ชันนี้"
    ),
    openapi_tags=[
        {
            "name": "health",
            "description": "ตรวจสอบสุขภาพของบริการหลัก FastAPI, PostgreSQL และ Redis",
        },
        {
            "name": "parcels",
            "description": "สร้างและจัดการพัสดุ การแบ่งหน้า การกรอง และการเปลี่ยนสถานะ",
        },
    ],
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(health_router)
app.include_router(parcel_router)
