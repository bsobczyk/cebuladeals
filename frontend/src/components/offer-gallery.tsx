"use client";

import { useState } from "react";
import Image from "next/image";

import { cn } from "@/lib/utils";

export function OfferGallery({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const [selected, setSelected] = useState(0);

  return (
    <div className="space-y-3">
      <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-muted ring-1 ring-foreground/10">
        <Image
          key={images[selected]}
          src={images[selected]}
          alt={`${title} — zdjęcie ${selected + 1} z ${images.length}`}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 66vw"
          className="object-cover"
        />
        <span className="absolute right-3 bottom-3 rounded-md bg-background/85 px-2 py-1 text-xs font-medium backdrop-blur-sm">
          {selected + 1} / {images.length}
        </span>
      </div>

      <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
        {images.map((src, index) => (
          <button
            key={src}
            type="button"
            onClick={() => setSelected(index)}
            aria-label={`Pokaż zdjęcie ${index + 1}`}
            aria-current={index === selected}
            className={cn(
              "relative aspect-[4/3] overflow-hidden rounded-lg ring-1 ring-foreground/10 transition-all",
              index === selected
                ? "ring-2 ring-primary"
                : "opacity-70 hover:opacity-100",
            )}
          >
            <Image
              src={src}
              alt=""
              fill
              sizes="120px"
              className="object-cover"
            />
          </button>
        ))}
      </div>
    </div>
  );
}
