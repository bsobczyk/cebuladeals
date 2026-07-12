import { apiGetOffer, apiGetOffers, apiGetPortals } from "./api";
import { apiOfferToOffer, portalNamesById } from "./mappers";
import type { Offer } from "./types";

/**
 * Warstwa dostępu do danych ofert — od Etapu 3 dane pochodzą
 * z Property Service (REST API), sygnatury bez zmian.
 */

export async function getOffers(): Promise<Offer[]> {
  const [portals, page] = await Promise.all([apiGetPortals(), apiGetOffers()]);
  const portalNames = portalNamesById(portals);
  return page.items.map((item) => apiOfferToOffer(item, portalNames));
}

export async function getOfferById(id: string): Promise<Offer | undefined> {
  const [portals, apiOffer] = await Promise.all([
    apiGetPortals(),
    apiGetOffer(id),
  ]);
  if (!apiOffer) return undefined;
  return apiOfferToOffer(apiOffer, portalNamesById(portals));
}
