"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { formatArea, formatDate, formatPrice, formatPricePerM2 } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Offer } from "@/lib/types";

type SortKey = "price" | "pricePerM2" | "areaM2" | "roomsCount" | "createdAt";
type SortDirection = "asc" | "desc";

const SORT_VALUES: Record<SortKey, (offer: Offer) => number> = {
  price: (o) => o.price,
  pricePerM2: (o) => o.pricePerM2,
  areaM2: (o) => o.areaM2 ?? 0,
  roomsCount: (o) => o.roomsCount ?? 0,
  createdAt: (o) => new Date(o.createdAt).getTime(),
};

function SortableHead({
  label,
  sortKey,
  activeKey,
  direction,
  onSort,
  className,
}: {
  label: string;
  sortKey: SortKey;
  activeKey: SortKey;
  direction: SortDirection;
  onSort: (key: SortKey) => void;
  className?: string;
}) {
  const isActive = activeKey === sortKey;
  return (
    <TableHead
      className={className}
      aria-sort={
        isActive ? (direction === "asc" ? "ascending" : "descending") : "none"
      }
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn(
          "flex items-center gap-1 rounded-sm transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          isActive && "text-primary",
        )}
      >
        {label}
        {isActive ? (
          direction === "asc" ? (
            <ArrowUp className="size-3.5" />
          ) : (
            <ArrowDown className="size-3.5" />
          )
        ) : (
          <ArrowUpDown className="size-3.5 opacity-40" />
        )}
      </button>
    </TableHead>
  );
}

export function OffersTable({ offers }: { offers: Offer[] }) {
  const [sortKey, setSortKey] = useState<SortKey>("createdAt");
  const [direction, setDirection] = useState<SortDirection>("desc");

  const handleSort = (key: SortKey) => {
    if (key === sortKey) {
      setDirection((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      // Daty domyślnie od najnowszych, wartości liczbowe od najniższych
      setDirection(key === "createdAt" ? "desc" : "asc");
    }
  };

  const sorted = useMemo(() => {
    const value = SORT_VALUES[sortKey];
    const factor = direction === "asc" ? 1 : -1;
    return [...offers].sort((a, b) => (value(a) - value(b)) * factor);
  }, [offers, sortKey, direction]);

  return (
    <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50 hover:bg-muted/50">
            <TableHead className="w-24 pl-4">Zdjęcie</TableHead>
            <TableHead className="min-w-56">Oferta</TableHead>
            <SortableHead
              label="Cena"
              sortKey="price"
              activeKey={sortKey}
              direction={direction}
              onSort={handleSort}
            />
            <SortableHead
              label="Cena/m²"
              sortKey="pricePerM2"
              activeKey={sortKey}
              direction={direction}
              onSort={handleSort}
            />
            <SortableHead
              label="Metraż"
              sortKey="areaM2"
              activeKey={sortKey}
              direction={direction}
              onSort={handleSort}
            />
            <SortableHead
              label="Pokoje"
              sortKey="roomsCount"
              activeKey={sortKey}
              direction={direction}
              onSort={handleSort}
            />
            <TableHead>Status</TableHead>
            <SortableHead
              label="Dodano"
              sortKey="createdAt"
              activeKey={sortKey}
              direction={direction}
              onSort={handleSort}
              className="pr-4"
            />
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((offer) => (
            <TableRow key={offer.id} className="group">
              <TableCell className="pl-4">
                <Link
                  href={`/offers/${offer.id}`}
                  tabIndex={-1}
                  className="relative block h-12 w-16 overflow-hidden rounded-md bg-muted ring-1 ring-foreground/10"
                >
                  <Image
                    src={offer.images[0]}
                    alt=""
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </Link>
              </TableCell>
              <TableCell className="max-w-72">
                <Link
                  href={`/offers/${offer.id}`}
                  className="block focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <p className="flex items-center gap-1.5 font-medium group-hover:text-primary">
                    {offer.portalIcon && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={offer.portalIcon}
                        alt={offer.portalName}
                        title={offer.portalName}
                        className="size-4 shrink-0 rounded-[3px] object-contain"
                      />
                    )}
                    <span className="truncate">{offer.title}</span>
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {offer.city}
                    {offer.district ? `, ${offer.district}` : ""}
                  </p>
                </Link>
              </TableCell>
              <TableCell className="font-medium">
                {offer.price ? formatPrice(offer.price) : "—"}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {offer.pricePerM2 ? formatPricePerM2(offer.pricePerM2) : "—"}
              </TableCell>
              <TableCell>{formatArea(offer.areaM2)}</TableCell>
              <TableCell>{offer.roomsCount ?? "—"}</TableCell>
              <TableCell>
                <StatusBadge status={offer.status} />
              </TableCell>
              <TableCell className="pr-4 text-muted-foreground">
                {formatDate(offer.createdAt)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
