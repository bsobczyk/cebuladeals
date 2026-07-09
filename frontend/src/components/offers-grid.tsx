import { PropertyCard } from "@/components/property-card";
import type { Offer } from "@/lib/types";

export function OffersGrid({ offers }: { offers: Offer[] }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {offers.map((offer, index) => (
        <PropertyCard key={offer.id} offer={offer} priority={index < 4} />
      ))}
    </div>
  );
}
