"use client";

import { useEffect, useMemo, useState } from "react";
import { LayoutGrid, Search, SearchX, Table2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { OffersGrid } from "@/components/offers-grid";
import { OffersTable } from "@/components/offers-table";
import { STATUS_LABELS } from "@/components/status-badge";
import type { Offer, OfferStatus } from "@/lib/types";

type StatusFilter = OfferStatus | "all";
type ViewMode = "grid" | "table";

const VIEW_STORAGE_KEY = "cebul.offers-view";

export function OffersBrowser({ offers }: { offers: Offer[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [view, setView] = useState<ViewMode>("grid");

  // Zapamiętany wybór widoku — odczyt po montażu (bezpieczne dla hydracji)
  useEffect(() => {
    const stored = window.localStorage.getItem(VIEW_STORAGE_KEY);
    if (stored === "grid" || stored === "table") setView(stored);
  }, []);

  const changeView = (mode: ViewMode) => {
    setView(mode);
    window.localStorage.setItem(VIEW_STORAGE_KEY, mode);
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return offers.filter((offer) => {
      if (status !== "all" && offer.status !== status) return false;
      if (!needle) return true;
      const haystack =
        `${offer.title} ${offer.city} ${offer.district ?? ""} ${offer.address ?? ""}`.toLowerCase();
      return haystack.includes(needle);
    });
  }, [offers, query, status]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Szukaj po tytule, dzielnicy, adresie…"
            className="pl-9"
            aria-label="Filtruj oferty"
          />
        </div>
        <div className="flex items-center gap-3">
          <Select
            value={status}
            onValueChange={(value) => setStatus(value as StatusFilter)}
          >
            <SelectTrigger
              className="flex-1 sm:w-44"
              aria-label="Filtruj po statusie"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Wszystkie statusy</SelectItem>
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div
            role="group"
            aria-label="Tryb widoku"
            className="flex shrink-0 items-center gap-0.5 rounded-lg border p-0.5"
          >
            <Button
              variant={view === "grid" ? "secondary" : "ghost"}
              size="icon-sm"
              onClick={() => changeView("grid")}
              aria-label="Widok kafelków"
              aria-pressed={view === "grid"}
            >
              <LayoutGrid />
            </Button>
            <Button
              variant={view === "table" ? "secondary" : "ghost"}
              size="icon-sm"
              onClick={() => changeView("table")}
              aria-label="Widok tabeli"
              aria-pressed={view === "table"}
            >
              <Table2 />
            </Button>
          </div>
        </div>
      </div>

      <p className="text-sm text-muted-foreground" role="status">
        {filtered.length === offers.length
          ? `${offers.length} ofert w bazie`
          : `${filtered.length} z ${offers.length} ofert`}
      </p>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <SearchX className="size-8 text-muted-foreground" />
          <div>
            <p className="font-medium">Brak wyników</p>
            <p className="text-sm text-muted-foreground">
              Zmień frazę wyszukiwania lub wyczyść filtry.
            </p>
          </div>
        </div>
      ) : view === "grid" ? (
        <OffersGrid offers={filtered} />
      ) : (
        <OffersTable offers={filtered} />
      )}
    </div>
  );
}
