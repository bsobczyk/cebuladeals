/**
 * Proxy do Scraper Service — adres serwisu jest wewnętrzny (sieć Dockera),
 * więc przeglądarka rozmawia z własnym backendem Next.js.
 */

const SCRAPER_API_URL = process.env.SCRAPER_API_URL ?? "http://localhost:8001";

export async function POST(): Promise<Response> {
  const response = await fetch(`${SCRAPER_API_URL}/scrape/run`, {
    method: "POST",
    cache: "no-store",
  });
  const body = await response.json().catch(() => ({}));
  return Response.json(body, { status: response.status });
}

export async function GET(): Promise<Response> {
  const response = await fetch(`${SCRAPER_API_URL}/scrape/status`, {
    cache: "no-store",
  });
  const body = await response.json().catch(() => ({}));
  return Response.json(body, { status: response.status });
}
