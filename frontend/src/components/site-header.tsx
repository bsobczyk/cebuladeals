import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <Image
            src="/assets/logo/logo.png"
            alt="Logo CebulaDeals"
            width={32}
            height={32}
            className="size-8 rounded-lg object-contain"
            priority
          />
          <span className="text-base font-semibold tracking-tight">
            Cebula<span className="text-primary">Deals</span>
          </span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <Button variant="ghost" asChild>
            <Link href="/">Oferty</Link>
          </Button>
          <Button asChild>
            <Link href="/offers/new">
              <Plus data-icon="inline-start" />
              <span className="hidden sm:inline">Dodaj ofertę</span>
              <span className="sm:hidden">Dodaj</span>
            </Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}
