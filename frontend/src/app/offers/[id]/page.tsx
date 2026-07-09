import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Armchair,
  BedDouble,
  Building2,
  CalendarDays,
  Check,
  ExternalLink,
  Flame,
  KeyRound,
  Layers,
  Mail,
  MapPin,
  Minus,
  PaintRoller,
  Phone,
  Ruler,
  Scale,
  Warehouse,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { OfferGallery } from "@/components/offer-gallery";
import { StatusBadge } from "@/components/status-badge";
import {
  formatArea,
  formatDate,
  formatFloor,
  formatPrice,
  formatPricePerM2,
  formatRooms,
} from "@/lib/format";
import { getOfferById, getOffers } from "@/lib/offers";

export async function generateMetadata(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const offer = await getOfferById(id);
  return { title: offer?.title ?? "Oferta" };
}

export async function generateStaticParams() {
  const offers = await getOffers();
  return offers.map((offer) => ({ id: offer.id }));
}

function Param({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}

function Amenity({ label, available }: { label: string; available: boolean }) {
  return (
    <span className="flex items-center gap-1.5 text-sm">
      {available ? (
        <Check className="size-4 text-emerald-600 dark:text-emerald-400" />
      ) : (
        <Minus className="size-4 text-muted-foreground/60" />
      )}
      <span className={available ? "" : "text-muted-foreground/60 line-through"}>
        {label}
      </span>
    </span>
  );
}

export default async function OfferDetailsPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const offer = await getOfferById(id);
  if (!offer) notFound();

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/">
          <ArrowLeft data-icon="inline-start" />
          Wróć do listy
        </Link>
      </Button>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={offer.status} />
            <Badge variant="outline">{offer.portalName}</Badge>
            {offer.marketType && (
              <Badge variant="outline" className="capitalize">
                rynek {offer.marketType}
              </Badge>
            )}
          </div>
          <h1 className="max-w-3xl text-xl font-semibold tracking-tight sm:text-2xl">
            {offer.title}
          </h1>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-4 text-primary" />
            {offer.city}, {offer.district}
            {offer.address ? `, ${offer.address}` : ""}
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {formatPrice(offer.price)}
          </p>
          <p className="text-sm text-muted-foreground">
            {formatPricePerM2(offer.pricePerM2)}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <OfferGallery images={offer.images} title={offer.title} />

          <Card>
            <CardHeader>
              <CardTitle>Parametry</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Param icon={Ruler} label="Powierzchnia" value={formatArea(offer.areaM2)} />
              <Param
                icon={BedDouble}
                label="Pokoje"
                value={formatRooms(offer.roomsCount)}
              />
              <Param icon={Building2} label="Piętro" value={formatFloor(offer.floor)} />
              <Param
                icon={Warehouse}
                label="Rodzaj zabudowy"
                value={offer.buildingType ?? "—"}
              />
              <Param
                icon={Flame}
                label="Ogrzewanie"
                value={offer.heatingType ?? "—"}
              />
              <Param
                icon={PaintRoller}
                label="Stan wykończenia"
                value={offer.finishingState ?? "—"}
              />
              <Param
                icon={Scale}
                label="Forma własności"
                value={offer.ownershipForm ?? "—"}
              />
              <Param
                icon={KeyRound}
                label="Czynsz"
                value={
                  offer.rentAmount !== undefined
                    ? `${formatPrice(offer.rentAmount)} / mies.`
                    : "—"
                }
              />
              <Param
                icon={CalendarDays}
                label="Dostępne od"
                value={
                  offer.availableFrom ? formatDate(offer.availableFrom) : "od zaraz"
                }
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Udogodnienia</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-x-6 gap-y-2">
              <Amenity label="Balkon / taras" available={offer.hasBalcony} />
              <Amenity label="Winda" available={offer.hasElevator} />
              <Amenity label="Piwnica / komórka" available={offer.hasBasement} />
              <Amenity label="Umeblowane" available={offer.isFurnished ?? false} />
              {offer.isTwoStory && (
                <span className="flex items-center gap-1.5 text-sm">
                  <Layers className="size-4 text-primary" />
                  Dwupoziomowe
                </span>
              )}
              {offer.advertiserType && (
                <span className="flex items-center gap-1.5 text-sm">
                  <Armchair className="size-4 text-primary" />
                  Ogłoszeniodawca: {offer.advertiserType}
                </span>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Opis</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed whitespace-pre-line text-foreground/90">
                {offer.description}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle>Opiekun oferty</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                  {offer.agent.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                </span>
                <div>
                  <p className="text-sm font-medium">{offer.agent.name}</p>
                  <p className="text-xs text-muted-foreground">Agent Cebul.io</p>
                </div>
              </div>
              <Separator />
              <div className="grid gap-2">
                <Button asChild>
                  <a href={`tel:${offer.agent.phone.replaceAll(" ", "")}`}>
                    <Phone data-icon="inline-start" />
                    {offer.agent.phone}
                  </a>
                </Button>
                <Button variant="outline" asChild>
                  <a href={`mailto:${offer.agent.email}`}>
                    <Mail data-icon="inline-start" />
                    Napisz e-mail
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Źródło ogłoszenia</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Dodano {formatDate(offer.createdAt)} • {offer.portalName}
              </p>
              <Button variant="outline" size="sm" asChild>
                <a href={offer.url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink data-icon="inline-start" />
                  Otwórz na portalu
                  <ArrowUpRight data-icon="inline-end" />
                </a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
