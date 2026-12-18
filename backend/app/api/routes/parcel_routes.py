from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.cache.redis import ParcelCache
from app.db.session import get_db_session
from app.models.parcel import ParcelStatus
from app.schemas.parcel import (
    ParcelCreate,
    ParcelPage,
    ParcelResponse,
    ParcelStatusUpdate,
)
from app.services.parcel_service import ParcelService

router = APIRouter(prefix="/api/v1/parcels", tags=["parcels"])


@router.post(
    "",
    response_model=ParcelResponse,
    status_code=status.HTTP_201_CREATED,
    summary="สร้างพัสดุใหม่",
    description="สร้างพัสดุและกำหนดสถานะเริ่มต้นเป็น PENDING โดยอัตโนมัติ หมายเลขติดตามต้องไม่ซ้ำ",
    responses={
        409: {"description": "หมายเลขติดตามซ้ำ"},
        422: {"description": "ข้อมูล Request ไม่ผ่าน Pydantic validation"},
    },
)
async def create_parcel(
    data: ParcelCreate,
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> ParcelResponse:
    parcel = await ParcelService(session).create(data)
    return ParcelResponse.model_validate(parcel)


@router.get(
    "",
    response_model=ParcelPage,
    summary="แสดงรายการพัสดุ",
    description="ดึงรายการพัสดุเรียงจากวันที่สร้างล่าสุด พร้อมรองรับการแบ่งหน้าและกรองตามสถานะ",
    responses={
        422: {"description": "ค่า page, page_size หรือ status ไม่ถูกต้อง"},
    },
)
async def get_parcels(
    session: Annotated[AsyncSession, Depends(get_db_session)],
    page: Annotated[int, Query(ge=1, description="หมายเลขหน้า เริ่มต้นที่ 1")] = 1,
    page_size: Annotated[
        int, Query(ge=1, le=100, description="จำนวนรายการต่อหน้า เริ่มต้น 10 สูงสุด 100")
    ] = 10,
    status_filter: Annotated[
        ParcelStatus | None,
        Query(alias="status", description="กรองด้วย PENDING, PACKED, SHIPPED, DELIVERED หรือ CANCELLED"),
    ] = None,
) -> ParcelPage:
    result = await ParcelService(session).list(page, page_size, status_filter)
    return ParcelPage.model_validate(result)


@router.get(
    "/{parcel_id}",
    response_model=ParcelResponse,
    summary="ดูรายละเอียดพัสดุ",
    description="ดึงรายละเอียดพัสดุตาม UUID จาก Redis cache หรือ PostgreSQL",
    responses={
        404: {"description": "ไม่พบพัสดุตาม parcel_id"},
        422: {"description": "รูปแบบ parcel_id ไม่ใช่ UUID ที่ถูกต้อง"},
    },
)
async def get_parcel(
    parcel_id: UUID,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> ParcelResponse:
    cache = ParcelCache(request.app.state.redis)
    cached = await cache.get(parcel_id)
    if cached is not None:
        return ParcelResponse.model_validate(cached)

    parcel = await ParcelService(session).get_by_id(parcel_id)
    response = ParcelResponse.model_validate(parcel)
    await cache.set(parcel_id, response.model_dump(mode="json"))
    return response


@router.patch(
    "/{parcel_id}/status",
    response_model=ParcelResponse,
    summary="เปลี่ยนสถานะพัสดุ",
    description="เปลี่ยนสถานะตามลำดับ PENDING → PACKED → SHIPPED → DELIVERED หรือยกเลิกจาก PENDING หรือ PACKED",
    responses={
        400: {"description": "การเปลี่ยนสถานะไม่ถูกต้องตาม business rules"},
        404: {"description": "ไม่พบพัสดุตาม parcel_id"},
        422: {"description": "รูปแบบ UUID หรือสถานะไม่ถูกต้อง"},
    },
)
async def update_parcel_status(
    parcel_id: UUID,
    data: ParcelStatusUpdate,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> ParcelResponse:
    parcel = await ParcelService(session).update_status(
        parcel_id, ParcelStatus(data.status)
    )
    await ParcelCache(request.app.state.redis).invalidate(parcel_id)
    return ParcelResponse.model_validate(parcel)
