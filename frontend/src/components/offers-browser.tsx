"use client";

import { useEffect, useMemo, useState } from "react";
import { FilterX, LayoutGrid, Search, SearchX, Table2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FilterChip } from "@/components/filter-chip";
import { OffersGrid } from "@/components/offers-grid";
import { OffersTable } from "@/components/offers-table";
import { STATUS_LABELS } from "@/components/status-badge";
import type { Offer, OfferStatus } from "@/lib/types";

type StatusFilter = OfferStatus | "all";
type ViewMode = "grid" | "table";
type DayFilter = "today" | "yesterday";

const VIEW_STORAGE_KEY = "cebul.offers-view";

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function NumberField({
  value,
  onChange,
  placeholder,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
}) {
  return (
    <Input
      type="number"
      min="0"
      inputMode="numeric"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className="h-8 w-24"
    />
  );
}

export function OffersBrowser({ offers }: { offers: Offer[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [view, setView] = useState<ViewMode>("grid");
  // Miasta odznaczone przez użytkownika (domyślnie wszystkie włączone)
  const [hiddenCities, setHiddenCities] = useState<Set<string>>(new Set());
  const [days, setDays] = useState<Set<DayFilter>>(new Set());
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [ppm2Min, setPpm2Min] = useState("");
  const [ppm2Max, setPpm2Max] = useState("");

  useEffect(() => {
    const stored = window.localStorage.getItem(VIEW_STORAGE_KEY);
    if (stored === "grid" || stored === "table") setView(stored);
  }, []);

  const changeView = (mode: ViewMode) => {
    setView(mode);
    window.localStorage.setItem(VIEW_STORAGE_KEY, mode);
  };

  const cities = useMemo(
    () => [...new Set(offers.map((offer) => offer.city))].sort(),
    [offers],
  );

  const toggleCity = (city: string) =>
    setHiddenCities((previous) => {
      const next = new Set(previous);
      if (next.has(city)) next.delete(city);
      else next.add(city);
      return next;
    });

  const toggleDay = (day: DayFilter) =>
    setDays((previous) => {
      const next = new Set(previous);
      if (next.has(day)) next.delete(day);
      else next.add(day);
      return next;
    });

  const hasActiveFilters =
    query.trim() !== "" ||
    status !== "all" ||
    hiddenCities.size > 0 ||
    days.size > 0 ||
    [priceMin, priceMax, ppm2Min, ppm2Max].some((value) => value !== "");

  const clearFilters = () => {
    setQuery("");
    setStatus("all");
    setHiddenCities(new Set());
    setDays(new Set());
    setPriceMin("");
    setPriceMax("");
    setPpm2Min("");
    setPpm2Max("");
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const min = Number(priceMin) || 0;
    const max = Number(priceMax) || Infinity;
    const m2Min = Number(ppm2Min) || 0;
    const m2Max = Number(ppm2Max) || Infinity;

    return offers.filter((offer) => {
      if (hiddenCities.has(offer.city)) return false;
      if (status !== "all" && offer.status !== status) return false;

      // Aktywny filtr cenowy wyklucza oferty bez ceny ("Zapytaj o cenę")
      const priceFilterActive = min > 0 || max < Infinity;
      if (priceFilterActive && !offer.price) return false;
      if (offer.price < min || offer.price > max) return false;

      const ppm2FilterActive = m2Min > 0 || m2Max < Infinity;
      if (ppm2FilterActive && !offer.pricePerM2) return false;
      if (offer.pricePerM2 < m2Min || offer.pricePerM2 > m2Max) return false;

      if (days.size > 0) {
        const published = new Date(offer.createdAt);
        const matchesDay =
          (days.has("today") && isSameDay(published, today)) ||
          (days.has("yesterday") && isSameDay(published, yesterday));
        if (!matchesDay) return false;
      }

      if (!needle) return true;
      const haystack =
        `${offer.title} ${offer.city} ${offer.district ?? ""} ${offer.address ?? ""}`.toLowerCase();
      return haystack.includes(needle);
    });
  }, [offers, query, status, hiddenCities, days, priceMin, priceMax, ppm2Min, ppm2Max]);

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

      {/* Pasek filtrów */}
      <div className="flex flex-col gap-4 rounded-xl border bg-card/50 p-4 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground uppercase">
            Miasta
          </span>
          {cities.map((city) => (
            <FilterChip
              key={city}
              label={city}
              active={!hiddenCities.has(city)}
              onToggle={() => toggleCity(city)}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground uppercase">
            Dodane
          </span>
          <FilterChip
            label="Z dzisiaj"
            active={days.has("today")}
            onToggle={() => toggleDay("today")}
          />
          <FilterChip
            label="Z wczoraj"
            active={days.has("yesterday")}
            onToggle={() => toggleDay("yesterday")}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground uppercase">
            Cena (zł)
          </span>
          <NumberField
            value={priceMin}
            onChange={setPriceMin}
            placeholder="od"
            ariaLabel="Cena minimalna"
          />
          <span className="text-muted-foreground">–</span>
          <NumberField
            value={priceMax}
            onChange={setPriceMax}
            placeholder="do"
            ariaLabel="Cena maksymalna"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground uppercase">
            Cena za m² (zł)
          </span>
          <NumberField
            value={ppm2Min}
            onChange={setPpm2Min}
            placeholder="od"
            ariaLabel="Cena za m² minimalna"
          />
          <span className="text-muted-foreground">–</span>
          <NumberField
            value={ppm2Max}
            onChange={setPpm2Max}
            placeholder="do"
            ariaLabel="Cena za m² maksymalna"
          />
        </div>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            <FilterX data-icon="inline-start" />
            Wyczyść filtry
          </Button>
        )}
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
              Zmień kryteria lub wyczyść filtry.
            </p>
          </div>
          {hasActiveFilters && (
            <Button variant="outline" size="sm" onClick={clearFilters}>
              <FilterX data-icon="inline-start" />
              Wyczyść filtry
            </Button>
          )}
        </div>
      ) : view === "grid" ? (
        <OffersGrid offers={filtered} />
      ) : (
        <OffersTable offers={filtered} />
      )}
    </div>
  );
}
