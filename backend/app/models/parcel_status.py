from app.models.parcel import ParcelStatus

VALID_TRANSITIONS: dict[ParcelStatus, tuple[ParcelStatus, ...]] = {
    ParcelStatus.PENDING: (ParcelStatus.PACKED, ParcelStatus.CANCELLED),
    ParcelStatus.PACKED: (ParcelStatus.SHIPPED, ParcelStatus.CANCELLED),
    ParcelStatus.SHIPPED: (ParcelStatus.DELIVERED,),
    ParcelStatus.DELIVERED: (),
    ParcelStatus.CANCELLED: (),
}
