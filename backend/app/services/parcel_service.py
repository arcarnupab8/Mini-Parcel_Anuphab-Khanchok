from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.parcel import Parcel, ParcelStatus
from app.models.parcel_status import VALID_TRANSITIONS
from app.repositories.parcel_repository import ParcelRepository
from app.schemas.parcel import ParcelCreate


class ParcelService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.repository = ParcelRepository(session)

    async def create(self, data: ParcelCreate) -> Parcel:
        existing = await self.repository.get_by_tracking_number(data.tracking_number)
        if existing:
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                detail=f"Tracking number '{data.tracking_number}' already exists.",
            )
        parcel = Parcel(
            tracking_number=data.tracking_number,
            sender_name=data.sender_name,
            receiver_name=data.receiver_name,
            destination=data.destination,
            status=ParcelStatus.PENDING.value,
        )
        try:
            parcel = await self.repository.create(parcel)
            await self.session.commit()
            await self.session.refresh(parcel)
            return parcel
        except IntegrityError as exc:
            await self.session.rollback()
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                detail=f"Tracking number '{data.tracking_number}' already exists.",
            ) from exc

    async def list(
        self, page: int, page_size: int, status_filter: ParcelStatus | None
    ) -> dict:
        items, total = await self.repository.list(page, page_size, status_filter)
        total_pages = (total + page_size - 1) // page_size
        return {
            "items": items,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": total_pages,
        }

    async def get_by_id(self, parcel_id: UUID) -> Parcel:
        parcel = await self.repository.get_by_id(parcel_id)
        if not parcel:
            raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Parcel not found.")
        return parcel

    async def update_status(self, parcel_id: UUID, new_status: ParcelStatus) -> Parcel:
        try:
            parcel = await self.repository.get_by_id_for_update(parcel_id)
            if not parcel:
                raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Parcel not found.")

            current = ParcelStatus(parcel.status)
            allowed = VALID_TRANSITIONS[current]
            if new_status not in allowed:
                raise HTTPException(
                    status.HTTP_400_BAD_REQUEST,
                    detail=f"Cannot transition parcel status from {current.value} to {new_status.value}.",
                )
            parcel.status = new_status.value
            await self.session.commit()
            await self.session.refresh(parcel)
            return parcel
        except HTTPException:
            await self.session.rollback()
            raise
