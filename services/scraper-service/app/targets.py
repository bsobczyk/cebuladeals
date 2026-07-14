from dataclasses import dataclass
from urllib.parse import quote

# Otodom wymaga województwa w ścieżce — słownik dla obsługiwanych miast.
# Nieznane miasto = czytelny błąd konfiguracyjny w logach zamiast złego URL-a.
CITY_TO_PROVINCE = {
    "dabrowa-gornicza": "slaskie",
    "bedzin": "slaskie",
    "sosnowiec": "slaskie",
    "czeladz": "slaskie",
    "katowice": "slaskie",
    "bytom": "slaskie",
    "gliwice": "slaskie",
    "zabrze": "slaskie",
    "chorzow": "slaskie",
    "tychy": "slaskie",
    "myslowice": "slaskie",
    "jaworzno": "slaskie",
    "krakow": "malopolskie",
    "warszawa": "mazowieckie",
    "wroclaw": "dolnoslaskie",
    "poznan": "wielkopolskie",
    "gdansk": "pomorskie",
    "lodz": "lodzkie",
}


# Nieruchomosci-online wymaga w zapytaniu nazwy miasta i ID lokalizacji —
# bez nich zwraca listę ogólnopolską zamiast miejskiej.
NIERUCHOMOSCI_ONLINE_CITIES = {
    "dabrowa-gornicza": ("Dąbrowa Górnicza", "47529"),
}


@dataclass(frozen=True)
class ScrapeTarget:
    portal: str  # "olx" | "otodom"
    city: str
    url: str
    descriptor: str


def parse_target(descriptor: str) -> ScrapeTarget:
    """
    Deskryptor: "<portal> <segmenty...> <miasto>", np.
      "olx mieszkania sprzedaz dabrowa-gornicza"
        -> https://www.olx.pl/nieruchomosci/mieszkania/sprzedaz/dabrowa-gornicza/
      "otodom sprzedaz dabrowa-gornicza"
        -> https://www.otodom.pl/pl/wyniki/sprzedaz/mieszkanie/slaskie/dabrowa-gornicza/dabrowa-gornicza/dabrowa-gornicza
    """
    tokens = descriptor.strip().lower().split()
    if len(tokens) < 3:
        raise ValueError(
            f"Deskryptor '{descriptor}' musi mieć format '<portal> <segmenty...> <miasto>'"
        )

    portal, *middle, city = tokens

    if portal == "olx":
        path = "/".join(["nieruchomosci", *middle, city])
        return ScrapeTarget(
            portal="olx",
            city=city,
            url=f"https://www.olx.pl/{path}/",
            descriptor=descriptor,
        )

    if portal == "gratka":
        path = "/".join(["nieruchomosci", *middle, city])
        return ScrapeTarget(
            portal="gratka",
            city=city,
            url=f"https://gratka.pl/{path}",
            descriptor=descriptor,
        )

    if portal == "morizon":
        path = "/".join([*middle, city])
        return ScrapeTarget(
            portal="morizon",
            city=city,
            url=f"https://www.morizon.pl/{path}/",
            descriptor=descriptor,
        )

    if portal == "nieruchomosci-online":
        location = NIERUCHOMOSCI_ONLINE_CITIES.get(city)
        if not location:
            raise ValueError(
                f"Brak ID lokalizacji dla miasta '{city}' — dodaj je do"
                " NIERUCHOMOSCI_ONLINE_CITIES"
            )
        city_name, location_id = location
        query = ",".join(middle)
        return ScrapeTarget(
            portal="nieruchomosci-online",
            city=city,
            url=(
                f"https://{city}.nieruchomosci-online.pl/szukaj.html"
                f"?3,{query},,{quote(city_name)}:{location_id}"
            ),
            descriptor=descriptor,
        )

    if portal == "otodom":
        province = CITY_TO_PROVINCE.get(city)
        if not province:
            raise ValueError(
                f"Nieznane województwo dla miasta '{city}' — dodaj je do CITY_TO_PROVINCE"
            )
        transaction = middle[0] if middle else "sprzedaz"
        estate = middle[1] if len(middle) > 1 else "mieszkanie"
        return ScrapeTarget(
            portal="otodom",
            city=city,
            url=(
                f"https://www.otodom.pl/pl/wyniki/{transaction}/{estate}"
                f"/{province}/{city}/{city}/{city}"
            ),
            descriptor=descriptor,
        )

    raise ValueError(f"Nieobsługiwany portal '{portal}' w deskryptorze '{descriptor}'")


def parse_targets(raw: str) -> list[ScrapeTarget]:
    return [parse_target(part) for part in raw.split(",") if part.strip()]
