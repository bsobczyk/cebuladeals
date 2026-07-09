import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { OfferStatus } from "@/lib/types";

export const STATUS_LABELS: Record<OfferStatus, string> = {
  active: "Aktywna",
  reserved: "Rezerwacja",
  sold: "Sprzedana",
  inactive: "Nieaktywna",
};

const STATUS_STYLES: Record<OfferStatus, string> = {
  active: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  reserved: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  sold: "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
  inactive: "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300",
};

export function StatusBadge({
  status,
  className,
}: {
  status: OfferStatus;
  className?: string;
}) {
  return (
    <Badge className={cn(STATUS_STYLES[status], className)}>
      {STATUS_LABELS[status]}
    </Badge>
  );
}
