const plnFormatter = new Intl.NumberFormat("pl-PL", {
  style: "currency",
  currency: "PLN",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("pl-PL", {
  maximumFractionDigits: 1,
});

export function formatPrice(value: number): string {
  return plnFormatter.format(value);
}

export function formatPricePerM2(value: number): string {
  return `${plnFormatter.format(value)}/m²`;
}

export function formatArea(value?: number): string {
  if (value === undefined) return "—";
  return `${numberFormatter.format(value)} m²`;
}

export function formatRooms(count?: number): string {
  if (count === undefined) return "—";
  if (count === 1) return "1 pokój";
  if (count >= 2 && count <= 4) return `${count} pokoje`;
  return `${count} pokoi`;
}

export function formatFloor(floor?: number): string {
  if (floor === undefined) return "—";
  if (floor === 0) return "parter";
  return `${floor}. piętro`;
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("pl-PL", { dateStyle: "long" }).format(
    new Date(iso),
  );
}
