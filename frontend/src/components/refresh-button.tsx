"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";

const POLL_INTERVAL_MS = 2000;
const MAX_WAIT_MS = 180_000;

interface ScrapeStatus {
  running: boolean;
  last_result?: { created?: number; skipped?: number; errors?: number } | null;
}

export function RefreshButton() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const refresh = async () => {
    setRefreshing(true);
    setMessage(null);
    try {
      // 409 = przebieg już trwa — wtedy po prostu czekamy na jego koniec
      await fetch("/api/scrape", { method: "POST" });

      const deadline = Date.now() + MAX_WAIT_MS;
      let status: ScrapeStatus = { running: true };
      while (Date.now() < deadline && mounted.current) {
        await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
        const response = await fetch("/api/scrape");
        status = (await response.json()) as ScrapeStatus;
        if (!status.running) break;
      }

      if (!mounted.current) return;

      const result = status.last_result;
      setMessage(
        result
          ? `Dodano ${result.created ?? 0}, pominięto ${result.skipped ?? 0}`
          : "Zakończono odświeżanie",
      );
      router.refresh();
    } catch {
      if (mounted.current) setMessage("Nie udało się odświeżyć — spróbuj ponownie");
    } finally {
      if (mounted.current) setRefreshing(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      {message && !refreshing && (
        <span className="text-sm text-muted-foreground" role="status">
          {message}
        </span>
      )}
      {refreshing && (
        <span className="text-sm text-muted-foreground" role="status">
          Trwa odświeżanie ogłoszeń…
        </span>
      )}
      <Button variant="outline" onClick={refresh} disabled={refreshing}>
        <RefreshCw
          data-icon="inline-start"
          className={refreshing ? "animate-spin" : undefined}
        />
        {refreshing ? "Odświeżanie…" : "Odśwież ogłoszenia"}
      </Button>
    </div>
  );
}
