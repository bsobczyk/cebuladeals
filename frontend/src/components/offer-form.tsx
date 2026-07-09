"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/** Zgodne ze słownikiem portali seedowanym w Property Service (migracja 0002). */
const PORTALS = ["Otodom", "OLX", "Gratka", "Morizon"];
const BUILDING_TYPES = [
  "Blok",
  "Kamienica",
  "Apartamentowiec",
  "Szeregowiec",
  "Dom wolnostojący",
];

const STEPS = [
  { title: "Podstawowe", description: "Tytuł, portal i typ oferty" },
  { title: "Lokalizacja i parametry", description: "Adres, metraż, układ" },
  { title: "Finanse i opis", description: "Ceny, dostępność, opis" },
] as const;

interface FormState {
  title: string;
  portalName: string;
  url: string;
  marketType: string;
  advertiserType: string;
  city: string;
  district: string;
  address: string;
  areaM2: string;
  roomsCount: string;
  floor: string;
  buildingType: string;
  hasBalcony: boolean;
  hasElevator: boolean;
  hasBasement: boolean;
  isFurnished: boolean;
  pricePerM2: string;
  rentAmount: string;
  ownershipForm: string;
  availableFrom: string;
  description: string;
}

const INITIAL_STATE: FormState = {
  title: "",
  portalName: "",
  url: "",
  marketType: "wtórny",
  advertiserType: "prywatny",
  city: "Wrocław",
  district: "",
  address: "",
  areaM2: "",
  roomsCount: "",
  floor: "",
  buildingType: "",
  hasBalcony: false,
  hasElevator: false,
  hasBasement: false,
  isFurnished: false,
  pricePerM2: "",
  rentAmount: "",
  ownershipForm: "",
  availableFrom: "",
  description: "",
};

function CheckboxField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors has-checked:border-primary/50 has-checked:bg-primary/5">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-4 accent-[var(--primary)]"
      />
      {label}
    </label>
  );
}

export function OfferForm() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(INITIAL_STATE);
  const [submitted, setSubmitted] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const stepValid = (index: number): boolean => {
    if (index === 0) return form.title.trim() !== "" && form.portalName !== "";
    if (index === 1)
      return (
        form.city.trim() !== "" &&
        Number(form.areaM2) > 0 &&
        Number(form.roomsCount) > 0
      );
    return Number(form.pricePerM2) > 0;
  };

  const handleSubmit = () => {
    if (!stepValid(2)) return;
    // Etap 3: POST /offers do Property Service — na razie tylko podgląd payloadu
    console.log("Nowa oferta (mock):", form);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
          <CheckCircle2 className="size-12 text-emerald-600 dark:text-emerald-400" />
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">Oferta zapisana (mock)</h2>
            <p className="max-w-md text-sm text-muted-foreground">
              W Etapie 3 formularz zostanie spięty z Property Service
              (POST /offers). Dane trafiły na razie do konsoli przeglądarki.
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild>
              <Link href="/">Wróć do listy ofert</Link>
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setForm(INITIAL_STATE);
                setStep(0);
                setSubmitted(false);
              }}
            >
              Dodaj kolejną
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Wskaźnik kroków */}
      <ol className="flex items-center gap-2">
        {STEPS.map((s, index) => (
          <li key={s.title} className="flex flex-1 items-center gap-2">
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                index < step && "bg-primary text-primary-foreground",
                index === step && "bg-primary text-primary-foreground ring-4 ring-primary/20",
                index > step && "bg-muted text-muted-foreground",
              )}
            >
              {index < step ? <Check className="size-3.5" /> : index + 1}
            </span>
            <div className="hidden min-w-0 sm:block">
              <p
                className={cn(
                  "truncate text-xs font-medium",
                  index === step ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {s.title}
              </p>
            </div>
            {index < STEPS.length - 1 && (
              <span
                className={cn(
                  "h-px flex-1",
                  index < step ? "bg-primary" : "bg-border",
                )}
              />
            )}
          </li>
        ))}
      </ol>

      <Card>
        <CardContent className="space-y-5">
          <div>
            <h2 className="font-medium">{STEPS[step].title}</h2>
            <p className="text-sm text-muted-foreground">
              {STEPS[step].description}
            </p>
          </div>
          <Separator />

          {step === 0 && (
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="title">Tytuł ogłoszenia *</Label>
                <Input
                  id="title"
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  placeholder="np. Słoneczne 3 pokoje z balkonem — Krzyki"
                  maxLength={255}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label>Portal *</Label>
                  <Select
                    value={form.portalName}
                    onValueChange={(v) => set("portalName", v)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Wybierz portal" />
                    </SelectTrigger>
                    <SelectContent>
                      {PORTALS.map((portal) => (
                        <SelectItem key={portal} value={portal}>
                          {portal}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="url">Link do ogłoszenia</Label>
                  <Input
                    id="url"
                    type="url"
                    value={form.url}
                    onChange={(e) => set("url", e.target.value)}
                    placeholder="https://…"
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label>Rynek</Label>
                  <Select
                    value={form.marketType}
                    onValueChange={(v) => set("marketType", v)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="wtórny">wtórny</SelectItem>
                      <SelectItem value="pierwotny">pierwotny</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Ogłoszeniodawca</Label>
                  <Select
                    value={form.advertiserType}
                    onValueChange={(v) => set("advertiserType", v)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="prywatny">prywatny</SelectItem>
                      <SelectItem value="firmowy">firmowy</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="city">Miasto *</Label>
                  <Input
                    id="city"
                    value={form.city}
                    onChange={(e) => set("city", e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="district">Dzielnica</Label>
                  <Input
                    id="district"
                    value={form.district}
                    onChange={(e) => set("district", e.target.value)}
                    placeholder="np. Krzyki"
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="address">Adres</Label>
                <Input
                  id="address"
                  value={form.address}
                  onChange={(e) => set("address", e.target.value)}
                  placeholder="np. ul. Drukarska 45"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="grid gap-2">
                  <Label htmlFor="areaM2">Powierzchnia (m²) *</Label>
                  <Input
                    id="areaM2"
                    type="number"
                    min="1"
                    step="0.1"
                    value={form.areaM2}
                    onChange={(e) => set("areaM2", e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="roomsCount">Liczba pokoi *</Label>
                  <Input
                    id="roomsCount"
                    type="number"
                    min="1"
                    value={form.roomsCount}
                    onChange={(e) => set("roomsCount", e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="floor">Piętro</Label>
                  <Input
                    id="floor"
                    type="number"
                    min="0"
                    value={form.floor}
                    onChange={(e) => set("floor", e.target.value)}
                    placeholder="0 = parter"
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label>Rodzaj zabudowy</Label>
                <Select
                  value={form.buildingType}
                  onValueChange={(v) => set("buildingType", v)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Wybierz rodzaj" />
                  </SelectTrigger>
                  <SelectContent>
                    {BUILDING_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Udogodnienia</Label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <CheckboxField
                    label="Balkon"
                    checked={form.hasBalcony}
                    onChange={(v) => set("hasBalcony", v)}
                  />
                  <CheckboxField
                    label="Winda"
                    checked={form.hasElevator}
                    onChange={(v) => set("hasElevator", v)}
                  />
                  <CheckboxField
                    label="Piwnica"
                    checked={form.hasBasement}
                    onChange={(v) => set("hasBasement", v)}
                  />
                  <CheckboxField
                    label="Umeblowane"
                    checked={form.isFurnished}
                    onChange={(v) => set("isFurnished", v)}
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="pricePerM2">Cena za m² (PLN) *</Label>
                  <Input
                    id="pricePerM2"
                    type="number"
                    min="1"
                    step="0.01"
                    value={form.pricePerM2}
                    onChange={(e) => set("pricePerM2", e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="rentAmount">Czynsz (PLN/mies.)</Label>
                  <Input
                    id="rentAmount"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.rentAmount}
                    onChange={(e) => set("rentAmount", e.target.value)}
                  />
                </div>
              </div>
              {Number(form.pricePerM2) > 0 && Number(form.areaM2) > 0 && (
                <p className="rounded-lg bg-primary/5 px-3 py-2 text-sm">
                  Cena całkowita:{" "}
                  <span className="font-semibold text-primary">
                    {new Intl.NumberFormat("pl-PL", {
                      style: "currency",
                      currency: "PLN",
                      maximumFractionDigits: 0,
                    }).format(Number(form.pricePerM2) * Number(form.areaM2))}
                  </span>
                </p>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="ownershipForm">Forma własności</Label>
                  <Input
                    id="ownershipForm"
                    value={form.ownershipForm}
                    onChange={(e) => set("ownershipForm", e.target.value)}
                    placeholder="np. pełna własność"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="availableFrom">Dostępne od</Label>
                  <Input
                    id="availableFrom"
                    type="date"
                    value={form.availableFrom}
                    onChange={(e) => set("availableFrom", e.target.value)}
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Opis oferty</Label>
                <Textarea
                  id="description"
                  rows={6}
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  placeholder="Pełny opis nieruchomości, stan budynku, okolica…"
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
        >
          <ArrowLeft data-icon="inline-start" />
          Wstecz
        </Button>
        {step < STEPS.length - 1 ? (
          <Button
            onClick={() => setStep((s) => s + 1)}
            disabled={!stepValid(step)}
          >
            Dalej
            <ArrowRight data-icon="inline-end" />
          </Button>
        ) : (
          <Button onClick={handleSubmit} disabled={!stepValid(2)}>
            <Check data-icon="inline-start" />
            Zapisz ofertę
          </Button>
        )}
      </div>
    </div>
  );
}
