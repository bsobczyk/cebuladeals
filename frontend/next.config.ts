import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Minimalny serwer produkcyjny kopiowany do obrazu Dockera
  output: "standalone",
  images: {
    // Mockowe zdjęcia nieruchomości (Etap 2) — docelowo własny storage/CDN
    remotePatterns: [
      { protocol: "https", hostname: "picsum.photos" },
      { protocol: "https", hostname: "fastly.picsum.photos" },
      // Miniatury scrapowanych ogłoszeń (OLX/Otodom używają wspólnego CDN)
      { protocol: "https", hostname: "**.olxcdn.com" },
      { protocol: "https", hostname: "**.otodomcdn.pl" },
      // Zdjęcia z Gratki/Morizon
      { protocol: "https", hostname: "**.staticmorizon.com.pl" },
      { protocol: "https", hostname: "**.cdngr.pl" },
      // Zdjęcia z Nieruchomosci-online
      { protocol: "https", hostname: "**.st-nieruchomosci-online.pl" },
    ],
  },
};

export default nextConfig;
