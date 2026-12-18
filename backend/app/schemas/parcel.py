from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, computed_field, field_validator

from app.models.parcel import ParcelStatus
from app.models.parcel_status import VALID_TRANSITIONS

ParcelStatusValue = Literal["PENDING", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"]


class ParcelCreate(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "tracking_number": "FKD202600001",
                "sender_name": "สมชาย ใจดี",
                "receiver_name": "สมหญิง รักเรียน",
                "destination": "กรุงเทพมหานคร",
            }
        }
    )

    tracking_number: str = Field(
        min_length=1,
        max_length=50,
        description="หมายเลขติดตามพัสดุ ต้องไม่ซ้ำและมีความยาว 1–50 ตัวอักษร",
    )
    sender_name: str = Field(
        min_length=1,
        max_length=255,
        description="ชื่อผู้ส่ง ต้องไม่ว่างหรือเป็นช่องว่างเท่านั้น",
    )
    receiver_name: str = Field(
        min_length=1,
        max_length=255,
        description="ชื่อผู้รับ ต้องไม่ว่างหรือเป็นช่องว่างเท่านั้น",
    )
    destination: str = Field(
        min_length=1,
        description="จุดหมายปลายทาง ต้องไม่ว่างหรือเป็นช่องว่างเท่านั้น",
    )

    @field_validator("tracking_number", "sender_name", "receiver_name", "destination")
    @classmethod
    def reject_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("must not be empty or whitespace")
        return value.strip()


class ParcelStatusUpdate(BaseModel):
    status: ParcelStatusValue = Field(
        description="สถานะพัสดุใหม่ ต้องเป็นหนึ่งใน PENDING, PACKED, SHIPPED, DELIVERED หรือ CANCELLED"
    )


class ParcelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    tracking_number: str
    sender_name: str
    receiver_name: str
    destination: str
    status: ParcelStatusValue
    created_at: datetime
    updated_at: datetime

    @computed_field
    @property
    def allowed_transitions(self) -> list[ParcelStatusValue]:
        transitions = VALID_TRANSITIONS[ParcelStatus(self.status)]
        return [status.value for status in transitions]


class ParcelPage(BaseModel):
    items: list[ParcelResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
