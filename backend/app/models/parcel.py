from datetime import datetime
from enum import Enum
from uuid import UUID, uuid4

from sqlalchemy import CheckConstraint, DateTime, Index, String, Text, func, text
from sqlalchemy.dialects.postgresql import UUID as PostgreSQLUUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class ParcelStatus(str, Enum):
    PENDING = "PENDING"
    PACKED = "PACKED"
    SHIPPED = "SHIPPED"
    DELIVERED = "DELIVERED"
    CANCELLED = "CANCELLED"


class Parcel(Base):
    __tablename__ = "parcels"
    __table_args__ = (
        CheckConstraint(
            "status IN ('PENDING', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED')",
            name="chk_parcels_status",
        ),
        Index("idx_parcels_created_at", "created_at", "id", postgresql_where=None),
        Index(
            "idx_parcels_status_created_at",
            "status",
            "created_at",
            "id",
            postgresql_where=None,
        ),
    )

    id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True), primary_key=True, default=uuid4
    )
    tracking_number: Mapped[str] = mapped_column(
        String(50), unique=True, nullable=False
    )
    sender_name: Mapped[str] = mapped_column(String(255), nullable=False)
    receiver_name: Mapped[str] = mapped_column(String(255), nullable=False)
    destination: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default=ParcelStatus.PENDING.value,
        server_default=text("'PENDING'"),
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )
