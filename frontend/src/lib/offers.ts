import { apiGetAllOffers, apiGetOffer, apiGetPortals } from "./api";
import { apiOfferToOffer, portalsById } from "./mappers";
import type { Offer } from "./types";

/**
 * Warstwa dostępu do danych ofert — od Etapu 3 dane pochodzą
 * z Property Service (REST API), sygnatury bez zmian.
 */

export async function getOffers(): Promise<Offer[]> {
  const [portals, items] = await Promise.all([
    apiGetPortals(),
    apiGetAllOffers(),
  ]);
  const portalMap = portalsById(portals);
  return items.map((item) => apiOfferToOffer(item, portalMap));
}

export async function getOfferById(id: string): Promise<Offer | undefined> {
  const [portals, apiOffer] = await Promise.all([
    apiGetPortals(),
    apiGetOffer(id),
  ]);
  if (!apiOffer) return undefined;
  return apiOfferToOffer(apiOffer, portalsById(portals));
}
