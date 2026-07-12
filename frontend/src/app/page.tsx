import { OffersBrowser } from "@/components/offers-browser";
import { RefreshButton } from "@/components/refresh-button";
import { getOffers } from "@/lib/offers";

export default async function DashboardPage() {
  const offers = await getOffers();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Oferty nieruchomości
          </h1>
          <p className="text-muted-foreground">
            Przeglądaj portfel ofert, filtruj i przechodź do szczegółów.
          </p>
        </div>
        <RefreshButton />
      </div>

      <OffersBrowser offers={offers} />
    </div>
  );
}
