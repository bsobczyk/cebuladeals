import Image from "next/image";
import Link from "next/link";
import { BedDouble, Building2, MapPin, Ruler } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/status-badge";
import {
  formatArea,
  formatFloor,
  formatPrice,
  formatPricePerM2,
  formatRooms,
} from "@/lib/format";
import type { Offer } from "@/lib/types";

export function PropertyCard({
  offer,
  priority = false,
}: {
  offer: Offer;
  /** Ustaw dla kafelków nad linią zgięcia — eager loading obrazka (LCP). */
  priority?: boolean;
}) {
  return (
    <Link
      href={`/offers/${offer.id}`}
      className="group block overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10 transition-all hover:shadow-lg hover:ring-primary/40 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <Image
          src={offer.images[0]}
          alt={offer.title}
          fill
          priority={priority}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <StatusBadge status={offer.status} className="absolute top-3 left-3 shadow-sm" />
        <Badge
          variant="secondary"
          className="absolute top-3 right-3 bg-background/85 text-foreground shadow-sm backdrop-blur-sm"
        >
          {offer.portalIcon && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={offer.portalIcon}
              alt=""
              className="size-3.5 rounded-[3px] object-contain"
            />
          )}
          {offer.portalName}
        </Badge>
      </div>

      <div className="space-y-3 p-4">
        <div>
          <p className="text-lg font-semibold tracking-tight">
            {offer.price ? formatPrice(offer.price) : "Zapytaj o cenę"}
          </p>
          <p className="text-sm text-muted-foreground">
            {offer.pricePerM2 ? formatPricePerM2(offer.pricePerM2) : "—"}
          </p>
        </div>

        <h3 className="line-clamp-2 text-sm leading-snug font-medium text-foreground">
          {offer.title}
        </h3>

        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-3.5 shrink-0 text-primary" />
          <span className="truncate">
            {offer.city}
            {offer.district ? `, ${offer.district}` : ""}
          </span>
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/60 pt-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Ruler className="size-3.5" />
            {formatArea(offer.areaM2)}
          </span>
          <span className="flex items-center gap-1">
            <BedDouble className="size-3.5" />
            {formatRooms(offer.roomsCount)}
          </span>
          <span className="flex items-center gap-1">
            <Building2 className="size-3.5" />
            {formatFloor(offer.floor)}
          </span>
        </div>
      </div>
    </Link>
  );
}
