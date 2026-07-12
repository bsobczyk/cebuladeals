from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.repositories import portal as portal_repo
from app.schemas.portal import PortalRead

router = APIRouter(prefix="/portals", tags=["portals"])


@router.get("", response_model=list[PortalRead])
async def list_portals(db: AsyncSession = Depends(get_db)) -> list[PortalRead]:
    return await portal_repo.list_all(db)
