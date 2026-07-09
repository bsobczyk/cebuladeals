import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.advertisement import Advertisement
from app.schemas.offer import OfferCreate


async def create(db: AsyncSession, data: OfferCreate) -> Advertisement:
    offer = Advertisement(**data.model_dump())
    db.add(offer)
    await db.commit()
    await db.refresh(offer)
    return offer


async def get(db: AsyncSession, offer_id: uuid.UUID) -> Advertisement | None:
    return await db.get(Advertisement, offer_id)


async def list_page(
    db: AsyncSession, page: int, page_size: int
) -> tuple[list[Advertisement], int]:
    total = await db.scalar(select(func.count()).select_from(Advertisement)) or 0
    result = await db.scalars(
        select(Advertisement)
        .order_by(Advertisement.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    return list(result), total
