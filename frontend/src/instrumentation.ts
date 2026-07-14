/**
 * Hook startowy Next.js — przy ENV=DEV zasila pustą bazę danymi
 * mockowymi przez publiczne API Property Service (POST /offers).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.ENV !== "DEV") return;

  const { apiCreateOffer, apiGetOffers, apiGetPortals, ApiError } =
    await import("./lib/api");
  const { offerToCreatePayload, portalIdsByName } = await import(
    "./lib/mappers"
  );
  const { mockOffers } = await import("./lib/mock-data");

  const log = (message: string) => console.log(`[seed] ${message}`);

  // Poczekaj aż API wstanie (kontener frontendu może wystartować szybciej)
  let page: Awaited<ReturnType<typeof apiGetOffers>> | undefined;
  for (let attempt = 1; attempt <= 15; attempt++) {
    try {
      page = await apiGetOffers(1, 1); // wystarczy total, bez pobierania danych
      break;
    } catch {
      if (attempt === 15) {
        console.error("[seed] Property Service niedostępny — pomijam seedowanie");
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }

  if (!page || page.total > 0) {
    log(`baza zawiera już ${page?.total} ofert — pomijam seedowanie`);
    return;
  }

  const portalIds = portalIdsByName(await apiGetPortals());

  let created = 0;
  let skipped = 0;
  for (const offer of mockOffers) {
    try {
      await apiCreateOffer(offerToCreatePayload(offer, portalIds));
      created++;
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        skipped++; // duplikat URL — oferta już istnieje
      } else {
        console.error(`[seed] błąd dla "${offer.title}":`, error);
      }
    }
  }
  log(`zakończono: dodano ${created}, pominięto ${skipped} z ${mockOffers.length} ofert`);
}
