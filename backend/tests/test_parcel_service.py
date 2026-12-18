from datetime import datetime, timezone
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest
from fastapi import HTTPException

from app.models.parcel import Parcel, ParcelStatus
from app.schemas.parcel import ParcelCreate, ParcelResponse
from app.services.parcel_service import ParcelService


class FakeSession:
    async def commit(self): pass
    async def rollback(self): pass
    async def refresh(self, parcel): pass


def parcel(status: ParcelStatus = ParcelStatus.PENDING) -> Parcel:
    now = datetime.now(timezone.utc)
    return Parcel(
        id=uuid4(),
        tracking_number="FKD202600001",
        sender_name="John Smith",
        receiver_name="David Brown",
        destination="Bangkok",
        status=status.value,
        created_at=now,
        updated_at=now,
    )


@pytest.mark.asyncio
async def test_create_parcel_successfully() -> None:
    service = ParcelService(FakeSession())
    service.repository = AsyncMock()
    service.repository.get_by_tracking_number.return_value = None
    service.repository.create.side_effect = lambda item: item
    result = await service.create(ParcelCreate(
        tracking_number="FKD202600001",
        sender_name="John Smith",
        receiver_name="David Brown",
        destination="Bangkok",
    ))
    assert result.status == "PENDING"


@pytest.mark.asyncio
async def test_reject_duplicate_tracking_number() -> None:
    service = ParcelService(FakeSession())
    service.repository = AsyncMock()
    service.repository.get_by_tracking_number.return_value = parcel()
    with pytest.raises(HTTPException) as caught:
        await service.create(ParcelCreate(
            tracking_number="FKD202600001", sender_name="John",
            receiver_name="David", destination="Bangkok",
        ))
    assert caught.value.status_code == 409


def test_reject_empty_required_fields() -> None:
    with pytest.raises(ValueError):
        ParcelCreate(
            tracking_number=" ",
            sender_name="John",
            receiver_name="David",
            destination="Bangkok",
        )


@pytest.mark.parametrize(
    ("status", "expected"),
    [
        (ParcelStatus.PENDING, ["PACKED", "CANCELLED"]),
        (ParcelStatus.PACKED, ["SHIPPED", "CANCELLED"]),
        (ParcelStatus.SHIPPED, ["DELIVERED"]),
        (ParcelStatus.DELIVERED, []),
        (ParcelStatus.CANCELLED, []),
    ],
)
def test_parcel_response_exposes_backend_allowed_transitions(
    status: ParcelStatus, expected: list[str]
) -> None:
    response = ParcelResponse.model_validate(parcel(status))

    assert response.allowed_transitions == expected


@pytest.mark.asyncio
async def test_reject_invalid_status_transition() -> None:
    service = ParcelService(FakeSession())
    service.repository = AsyncMock()
    service.repository.get_by_id_for_update.return_value = parcel(ParcelStatus.PENDING)
    with pytest.raises(HTTPException) as caught:
        await service.update_status(parcel().id, ParcelStatus.SHIPPED)
    assert caught.value.status_code == 400


@pytest.mark.asyncio
async def test_allow_valid_status_transition() -> None:
    item = parcel(ParcelStatus.PENDING)
    service = ParcelService(FakeSession())
    service.repository = AsyncMock()
    service.repository.get_by_id_for_update.return_value = item
    result = await service.update_status(item.id, ParcelStatus.PACKED)
    assert result.status == "PACKED"


@pytest.mark.asyncio
async def test_reject_delivered_status_update() -> None:
    item = parcel(ParcelStatus.DELIVERED)
    service = ParcelService(FakeSession())
    service.repository = AsyncMock()
    service.repository.get_by_id_for_update.return_value = item
    with pytest.raises(HTTPException) as caught:
        await service.update_status(item.id, ParcelStatus.CANCELLED)
    assert caught.value.status_code == 400


@pytest.mark.asyncio
async def test_reject_cancelled_status_update() -> None:
    item = parcel(ParcelStatus.CANCELLED)
    service = ParcelService(FakeSession())
    service.repository = AsyncMock()
    service.repository.get_by_id_for_update.return_value = item
    with pytest.raises(HTTPException) as caught:
        await service.update_status(item.id, ParcelStatus.PACKED)
    assert caught.value.status_code == 400


@pytest.mark.asyncio
async def test_get_parcel_detail_successfully() -> None:
    item = parcel()
    service = ParcelService(FakeSession())
    service.repository = AsyncMock()
    service.repository.get_by_id.return_value = item
    assert await service.get_by_id(item.id) is item


@pytest.mark.asyncio
async def test_get_nonexistent_parcel_returns_404() -> None:
    service = ParcelService(FakeSession())
    service.repository = AsyncMock()
    service.repository.get_by_id.return_value = None
    with pytest.raises(HTTPException) as caught:
        await service.get_by_id(uuid4())
    assert caught.value.status_code == 404
