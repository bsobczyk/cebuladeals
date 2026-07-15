"""
Ustalanie dzielnicy ogłoszenia.

Kolejność: dane portalu -> dopasowanie nazwy dzielnicy w tytule/opisie
(słownik rdzeni odpornych na polską odmianę) -> odwrotne geokodowanie
współrzędnych przez Nominatim (OSM), z cache i limitem 1 żądanie/s.
"""

import asyncio
import logging
import time
import unicodedata

import httpx

logger = logging.getLogger(__name__)

# Rdzenie nazw dzielnic (znormalizowane: małe litery, bez diakrytyków).
# Kolejność ma znaczenie — dłuższe/bardziej specyficzne rdzenie najpierw.
DISTRICT_STEMS: dict[str, list[tuple[str, str]]] = {
    "dabrowa-gornicza": [
        ("podleknic", "Podłęknice"),
        ("strzemieszyce mal", "Strzemieszyce Małe"),
        ("strzemieszyc", "Strzemieszyce Wielkie"),
        ("golonosk", "Gołonóg"),
        ("golonog", "Gołonóg"),
        ("zabkowic", "Ząbkowice"),
        ("mydlic", "Mydlice"),
        ("reden", "Reden"),
        ("leknic", "Łęknice"),
        ("pogori", "Pogoria"),
        ("ujejsc", "Ujejsce"),
        ("tucznaw", "Tucznawa"),
        ("bledow", "Błędów"),
        ("okradzionow", "Okradzionów"),
        ("losien", "Łosień"),
        ("losni", "Łosień"),
        ("antoniow", "Antoniów"),
        ("trzebieslawic", "Trzebiesławice"),
        ("korzeniec", "Korzeniec"),
        ("sikork", "Sikorka"),
        ("dziewiat", "Dziewiąty"),
        ("centrum", "Centrum"),
    ],
    "sosnowiec": [
        ("stary sosnowiec", "Stary Sosnowiec"),
        ("kazimierz gorniczy", "Kazimierz Górniczy"),
        ("ostrowy gornicze", "Ostrowy Górnicze"),
        ("debowa gora", "Dębowa Góra"),
        ("pogon", "Pogoń"),
        ("srodul", "Środula"),
        ("zagorz", "Zagórze"),
        ("klimontow", "Klimontów"),
        ("niwk", "Niwka"),
        ("milowic", "Milowice"),
        ("sielec", "Sielec"),
        ("dandowk", "Dańdówka"),
        ("porabk", "Porąbka"),
        ("maczki", "Maczki"),
        ("juliusz", "Juliusz"),
        ("srodmiesc", "Śródmieście"),
        ("centrum", "Śródmieście"),
    ],
    "zawiercie": [
        ("borowe pole", "Borowe Pole"),
        ("kromolow", "Kromołów"),
        ("blanowic", "Blanowice"),
        ("zerkowic", "Żerkowice"),
        ("skarzyc", "Skarżyce"),
        ("bzow", "Bzów"),
        ("marciszow", "Marciszów"),
        ("stawki", "Stawki"),
        ("argentyn", "Argentyna"),
        ("zuzanka", "Zuzanka"),
        ("warty", "Osiedle Warty"),
        ("centrum", "Centrum"),
        ("srodmiesc", "Centrum"),
    ],
}


def _normalize(text: str) -> str:
    decomposed = unicodedata.normalize("NFD", text.lower())
    stripped = "".join(c for c in decomposed if not unicodedata.combining(c))
    return stripped.replace("ł", "l")


def find_district(city_slug: str | None, *texts: str | None) -> str | None:
    """Szuka nazwy dzielnicy w przekazanych tekstach (tytuł, opis, ulica)."""
    stems = DISTRICT_STEMS.get(_normalize(city_slug or ""))
    if not stems:
        return None
    haystack = _normalize(" ".join(t for t in texts if t))
    for stem, canonical in stems:
        if stem in haystack:
            return canonical
    return None


class GeoDistrictResolver:
    """Geokodowanie Nominatim: współrzędne lub adres -> nazwa dzielnicy."""

    BASE_URL = "https://nominatim.openstreetmap.org"
    # Pola adresu OSM od najbardziej do najmniej "dzielnicowego"
    ADDRESS_KEYS = ("suburb", "quarter", "city_district", "neighbourhood", "hamlet")

    def __init__(self) -> None:
        self._cache: dict[tuple, str | None] = {}
        self._lock = asyncio.Lock()
        self._last_request = 0.0

    async def resolve(self, lat: float, lon: float) -> str | None:
        """Odwrotne geokodowanie współrzędnych ogłoszenia."""
        return await self._query(
            key=(round(lat, 3), round(lon, 3)),
            path="/reverse",
            params={"lat": lat, "lon": lon, "zoom": 14},
        )

    async def resolve_by_address(self, street: str, city: str) -> str | None:
        """Wyszukiwanie po adresie (ulica + miasto) — gdy brak współrzędnych."""
        return await self._query(
            key=(street.lower(), city.lower()),
            path="/search",
            params={"street": street, "city": city, "addressdetails": 1, "limit": 1},
        )

    async def _query(self, key: tuple, path: str, params: dict) -> str | None:
        if key in self._cache:
            return self._cache[key]

        async with self._lock:  # polityka Nominatim: max 1 żądanie/s
            elapsed = time.monotonic() - self._last_request
            if elapsed < 1.1:
                await asyncio.sleep(1.1 - elapsed)
            self._last_request = time.monotonic()

            district: str | None = None
            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    response = await client.get(
                        f"{self.BASE_URL}{path}",
                        params={
                            **params,
                            "format": "jsonv2",
                            "accept-language": "pl",
                        },
                        headers={"User-Agent": "CebulaDeals-scraper/0.1 (dev)"},
                    )
                    response.raise_for_status()
                    data = response.json()
                    if isinstance(data, list):  # /search zwraca listę wyników
                        data = data[0] if data else {}
                    address = data.get("address", {})
                    for field in self.ADDRESS_KEYS:
                        if address.get(field):
                            district = address[field]
                            break
            except Exception:
                logger.warning("Geokodowanie %s %s nie powiodło się", path, key)

            self._cache[key] = district
            return district


geo_resolver = GeoDistrictResolver()
