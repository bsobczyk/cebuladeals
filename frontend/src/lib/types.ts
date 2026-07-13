/**
 * Typy domenowe Cebul.io (frontend).
 *
 * Nazwy pól są camelCase — mapowanie na snake_case z Property Service
 * nastąpi w warstwie API w Etapie 3. Pola `status`, `price`, `images`
 * i `agent` istnieją na razie tylko po stronie frontendu.
 */

export type OfferStatus = "active" | "reserved" | "sold" | "inactive";

export type MarketType = "wtórny" | "pierwotny";

export type AdvertiserType = "prywatny" | "firmowy";

export interface AgentContact {
  name: string;
  phone: string;
  email: string;
}

export interface Offer {
  id: string;
  title: string;
  portalName: string;
  /** Ścieżka do ikony portalu (public/), np. /assets/logo/olx-logo.png */
  portalIcon?: string;
  url: string;
  status: OfferStatus;
  /** Pierwsze zdjęcie pełni rolę miniatury na kafelku. */
  images: string[];

  // Lokalizacja
  city: string;
  district?: string;
  address?: string;

  // Parametry (scrapowane oferty mogą ich nie mieć)
  areaM2?: number;
  roomsCount?: number;
  floor?: number;
  buildingType?: string;
  isTwoStory?: boolean;

  // Finanse
  /** Cena całkowita w PLN. */
  price: number;
  pricePerM2: number;
  rentAmount?: number;
  marketType?: MarketType;
  ownershipForm?: string;
  advertiserType?: AdvertiserType;
  availableFrom?: string;

  // Stan techniczny i udogodnienia
  heatingType?: string;
  finishingState?: string;
  isFurnished?: boolean;
  hasBalcony: boolean;
  hasElevator: boolean;
  hasBasement: boolean;

  description: string;
  createdAt: string;
  agent: AgentContact;
}
