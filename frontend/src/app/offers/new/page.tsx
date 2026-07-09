import type { Metadata } from "next";

import { OfferForm } from "@/components/offer-form";

export const metadata: Metadata = {
  title: "Dodaj ofertę",
};

export default function NewOfferPage() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Dodaj nową ofertę
        </h1>
        <p className="text-muted-foreground">
          Wypełnij trzy krótkie kroki — ofertę można później edytować.
        </p>
      </div>

      <OfferForm />
    </div>
  );
}
