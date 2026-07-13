import type { ApiOffer, ApiOfferCreate, ApiPortal } from "./api";
import type { AdvertiserType, MarketType, Offer } from "./types";

/**
 * Pola, których backend jeszcze nie przechowuje (status, zdjęcia, cena
 * całkowita, wizytówka agenta), są tu wyliczane lub podstawiane
 * placeholderami — do dodania w schemacie bazy w kolejnym etapie.
 */

const PLACEHOLDER_AGENT = {
  name: "Zespół Cebul.io",
  phone: "+48 600 000 000",
  email: "kontakt@cebul.io",
};

function placeholderImages(seed: string, count = 4): string[] {
  return Array.from(
    { length: count },
    (_, i) => `https://picsum.photos/seed/${seed}-${i + 1}/1200/900`,
  );
}

export function portalsById(portals: ApiPortal[]): Map<string, ApiPortal> {
  return new Map(portals.map((portal) => [portal.id, portal]));
}

export function portalIdsByName(portals: ApiPortal[]): Map<string, string> {
  return new Map(portals.map((portal) => [portal.name, portal.id]));
}

export function apiOfferToOffer(
  api: ApiOffer,
  portals: Map<string, ApiPortal>,
): Offer {
  const portal = portals.get(api.portal_id);
  const pricePerM2 = api.price_per_m2 !== null ? Number(api.price_per_m2) : 0;
  const areaM2 = api.area_m2 !== null ? Number(api.area_m2) : undefined;
  // Cena z bazy (migracja 0003); wyliczenie z m² tylko jako fallback
  const price =
    api.price !== null
      ? Number(api.price)
      : Math.round(pricePerM2 * (areaM2 ?? 0));

  // Prawdziwa galeria z portalu; miniatura lub placeholdery tylko w ostateczności
  const images = api.images?.length
    ? api.images
    : api.thumbnail_url
      ? [api.thumbnail_url]
      : placeholderImages(api.id);

  return {
    id: api.id,
    title: api.title,
    portalName: portal?.name ?? "—",
    portalIcon: portal?.icon_url ?? undefined,
    url: api.url,
    status: "active",
    images,
    city: api.city ?? "—",
    district: api.district ?? undefined,
    address: api.address ?? undefined,
    areaM2,
    roomsCount: api.rooms_count ?? undefined,
    floor: api.floor ?? undefined,
    buildingType: api.building_type ?? undefined,
    isTwoStory: api.is_two_story,
    price,
    pricePerM2,
    rentAmount:
      api.rent_currency_amount !== null
        ? Number(api.rent_currency_amount)
        : undefined,
    marketType: (api.market_type as MarketType | null) ?? undefined,
    ownershipForm: api.ownership_form ?? undefined,
    advertiserType: (api.advertiser_type as AdvertiserType | null) ?? undefined,
    availableFrom: api.available_from ?? undefined,
    heatingType: api.heating_type ?? undefined,
    finishingState: api.finishing_state ?? undefined,
    isFurnished: api.is_furnished ?? undefined,
    hasBalcony: api.has_balcony,
    hasElevator: api.has_elevator,
    hasBasement: api.has_basement,
    description: api.full_description ?? "",
    // Data publikacji na portalu; data dodania do bazy tylko jako fallback
    createdAt: api.published_at ?? api.created_at,
    agent: PLACEHOLDER_AGENT,
  };
}

/** Oferta (np. mock) → body POST /offers (tylko pola istniejące w backendzie). */
export function offerToCreatePayload(
  offer: Offer,
  portalIds: Map<string, string>,
): ApiOfferCreate {
  const portalId = portalIds.get(offer.portalName);
  if (!portalId) {
    throw new Error(`Nieznany portal "${offer.portalName}" — brak w GET /portals`);
  }

  return {
    title: offer.title,
    portal_id: portalId,
    url: offer.url,
    thumbnail_url: offer.images[0] ?? null,
    images: offer.images,
    external_id: null,
    published_at: offer.createdAt,
    city: offer.city,
    district: offer.district ?? null,
    address: offer.address ?? null,
    price: String(offer.price),
    price_per_m2: String(offer.pricePerM2),
    area_m2: offer.areaM2 !== undefined ? String(offer.areaM2) : null,
    rooms_count: offer.roomsCount ?? null,
    floor: offer.floor ?? null,
    is_high_ground_floor: false,
    building_type: offer.buildingType ?? null,
    is_two_story: offer.isTwoStory ?? false,
    rent_currency_amount:
      offer.rentAmount !== undefined ? String(offer.rentAmount) : null,
    market_type: offer.marketType ?? null,
    ownership_form: offer.ownershipForm ?? null,
    advertiser_type: offer.advertiserType ?? null,
    available_from: offer.availableFrom ?? null,
    heating_type: offer.heatingType ?? null,
    finishing_state: offer.finishingState ?? null,
    is_furnished: offer.isFurnished ?? null,
    has_balcony: offer.hasBalcony,
    has_elevator: offer.hasElevator,
    has_basement: offer.hasBasement,
    renovation_details: null,
    building_condition_notes: null,
    neighborhood_notes: null,
    full_description: offer.description,
  };
}
