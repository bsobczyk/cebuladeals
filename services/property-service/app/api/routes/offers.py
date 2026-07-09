import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.repositories import offer as offer_repo
from app.schemas.offer import OfferCreate, OfferPage, OfferRead

router = APIRouter(prefix="/offers", tags=["offers"])


@router.post("", response_model=OfferRead, status_code=status.HTTP_201_CREATED)
async def create_offer(
    payload: OfferCreate, db: AsyncSession = Depends(get_db)
) -> OfferRead:
    try:
        return await offer_repo.create(db, payload)
    except IntegrityError as exc:
        await db.rollback()
        cause = str(exc.orig)
        if "advertisements_url_key" in cause:
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                detail="Oferta z tym adresem URL już istnieje",
            ) from exc
        if "advertisements_portal_id_fkey" in cause:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Portal o podanym portal_id nie istnieje",
            ) from exc
        raise


@router.get("/{offer_id}", response_model=OfferRead)
async def get_offer(
    offer_id: uuid.UUID, db: AsyncSession = Depends(get_db)
) -> OfferRead:
    offer = await offer_repo.get(db, offer_id)
    if offer is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND, detail="Oferta o podanym id nie istnieje"
        )
    return offer


@router.get("", response_model=OfferPage)
async def list_offers(
    page: int = Query(1, ge=1, description="Numer strony (od 1)"),
    page_size: int = Query(20, ge=1, le=100, description="Liczba ofert na stronę"),
    db: AsyncSession = Depends(get_db),
) -> OfferPage:
    items, total = await offer_repo.list_page(db, page, page_size)
    return OfferPage(items=items, total=total, page=page, page_size=page_size)
