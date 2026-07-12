from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.portal import Portal


async def list_all(db: AsyncSession) -> list[Portal]:
    result = await db.scalars(select(Portal).order_by(Portal.name))
    return list(result)
