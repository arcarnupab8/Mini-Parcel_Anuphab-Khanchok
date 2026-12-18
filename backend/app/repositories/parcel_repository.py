from math import ceil
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.parcel import Parcel, ParcelStatus


class ParcelRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def create(self, parcel: Parcel) -> Parcel:
        self.session.add(parcel)
        await self.session.flush()
        return parcel

    async def get_by_tracking_number(self, tracking_number: str) -> Parcel | None:
        result = await self.session.execute(
            select(Parcel).where(Parcel.tracking_number == tracking_number)
        )
        return result.scalar_one_or_none()

    async def get_by_id(self, parcel_id: UUID) -> Parcel | None:
        result = await self.session.execute(select(Parcel).where(Parcel.id == parcel_id))
        return result.scalar_one_or_none()

    async def get_by_id_for_update(self, parcel_id: UUID) -> Parcel | None:
        result = await self.session.execute(
            select(Parcel).where(Parcel.id == parcel_id).with_for_update()
        )
        return result.scalar_one_or_none()

    async def list(
        self, page: int, page_size: int, status: ParcelStatus | None
    ) -> tuple[list[Parcel], int]:
        filters = [Parcel.status == status.value] if status else []
        count_query = select(func.count()).select_from(Parcel)
        if filters:
            count_query = count_query.where(*filters)
        total = (await self.session.execute(count_query)).scalar_one()

        query = select(Parcel)
        if filters:
            query = query.where(*filters)
        query = query.order_by(Parcel.created_at.desc(), Parcel.id.desc())
        query = query.offset((page - 1) * page_size).limit(page_size)
        result = await self.session.execute(query)
        return list(result.scalars().all()), total
