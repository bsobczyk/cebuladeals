/**
 * Serwerowy klient REST Property Service.
 *
 * Wszystkie wywołania odbywają się po stronie serwera Next.js
 * (Server Components / instrumentation), więc adres API nie musi
 * być publiczny (bez prefiksu NEXT_PUBLIC_).
 */

const API_URL = process.env.PROPERTY_API_URL ?? "http://localhost:8000";

/** Kształt oferty zwracany przez Property Service (OfferRead, snake_case). */
export interface ApiOffer {
  id: string;
  title: string;
  portal_id: string;
  url: string;
  thumbnail_url: string | null;
  images: string[] | null;
  external_id: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  city: string | null;
  district: string | null;
  address: string | null;
  price: string | null;
  price_per_m2: string | null;
  area_m2: string | null;
  rooms_count: number | null;
  floor: number | null;
  is_high_ground_floor: boolean;
  building_type: string | null;
  is_two_story: boolean;
  rent_currency_amount: string | null;
  market_type: "wtórny" | "pierwotny" | null;
  ownership_form: string | null;
  advertiser_type: string | null;
  available_from: string | null;
  heating_type: string | null;
  finishing_state: string | null;
  is_furnished: boolean | null;
  has_balcony: boolean;
  has_elevator: boolean;
  has_basement: boolean;
  renovation_details: string | null;
  building_condition_notes: string | null;
  neighborhood_notes: string | null;
  full_description: string | null;
}

export type ApiOfferCreate = Omit<ApiOffer, "id" | "created_at" | "updated_at">;

export interface ApiOfferPage {
  items: ApiOffer[];
  total: number;
  page: number;
  page_size: number;
}

export interface ApiPortal {
  id: string;
  name: string;
  url: string | null;
  has_api: boolean | null;
  icon_url: string | null;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    cache: "no-store",
    ...init,
  });
  if (!response.ok) {
    throw new ApiError(response.status, `${init?.method ?? "GET"} ${path}`);
  }
  return response.json() as Promise<T>;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    requestInfo: string,
  ) {
    super(`Property Service odpowiedział ${status} dla ${requestInfo}`);
    this.name = "ApiError";
  }
}

export function apiGetOffers(page = 1, pageSize = 100): Promise<ApiOfferPage> {
  return request<ApiOfferPage>(`/offers?page=${page}&page_size=${pageSize}`);
}

/** Pobiera wszystkie strony (API ogranicza page_size do 100). */
export async function apiGetAllOffers(): Promise<ApiOffer[]> {
  const first = await apiGetOffers(1);
  const pageCount = Math.ceil(first.total / first.page_size);
  if (pageCount <= 1) return first.items;

  const restPages = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, index) => apiGetOffers(index + 2)),
  );
  return [...first.items, ...restPages.flatMap((page) => page.items)];
}

export async function apiGetOffer(id: string): Promise<ApiOffer | null> {
  try {
    return await request<ApiOffer>(`/offers/${id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export function apiGetPortals(): Promise<ApiPortal[]> {
  return request<ApiPortal[]>("/portals");
}

export function apiCreateOffer(payload: ApiOfferCreate): Promise<ApiOffer> {
  return request<ApiOffer>("/offers", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}
