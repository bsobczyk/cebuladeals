import { mockOffers } from "./mock-data";
import type { Offer } from "./types";

/**
 * Warstwa dostępu do danych ofert.
 *
 * Etap 2: dane pochodzą z mocków. W Etapie 3 podmieniamy wnętrza tych
 * funkcji na fetch do Property Service (GET /offers, GET /offers/{id})
 * pod adresem z NEXT_PUBLIC_PROPERTY_API_URL — sygnatury zostają bez zmian.
 */

export async function getOffers(): Promise<Offer[]> {
  return [...mockOffers].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export async function getOfferById(id: string): Promise<Offer | undefined> {
  return mockOffers.find((offer) => offer.id === id);
}
