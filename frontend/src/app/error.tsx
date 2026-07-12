"use client";

import { RefreshCw, ServerCrash } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed py-20 text-center">
      <ServerCrash className="size-10 text-muted-foreground" />
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">Nie udało się pobrać danych</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          Property Service nie odpowiada. Upewnij się, że backend działa
          (docker compose up) i spróbuj ponownie.
        </p>
        {error.digest && (
          <p className="text-xs text-muted-foreground/60">Kod: {error.digest}</p>
        )}
      </div>
      <Button onClick={reset}>
        <RefreshCw data-icon="inline-start" />
        Spróbuj ponownie
      </Button>
    </div>
  );
}
