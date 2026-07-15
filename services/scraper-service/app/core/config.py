from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Konfiguracja scrapera — zmienne środowiskowe mają pierwszeństwo przed .env."""

    # Same cyfry = interwał w milisekundach, inaczej wyrażenie cron (5 pól)
    scraper_interval: str = "3600000"
    # Deskryptory celów rozdzielone przecinkami:
    # "<portal> <segmenty ścieżki...> <miasto>"
    scraper_targets: str = (
        "olx mieszkania sprzedaz dabrowa-gornicza,"
        "otodom sprzedaz dabrowa-gornicza,"
        "gratka mieszkania dabrowa-gornicza,"
        "morizon mieszkania dabrowa-gornicza,"
        "nieruchomosci-online mieszkanie sprzedaz dabrowa-gornicza,"
        "olx mieszkania sprzedaz sosnowiec,"
        "otodom sprzedaz sosnowiec,"
        "gratka mieszkania sosnowiec,"
        "morizon mieszkania sosnowiec,"
        "nieruchomosci-online mieszkanie sprzedaz sosnowiec,"
        "olx mieszkania sprzedaz zawiercie,"
        "otodom sprzedaz zawiercie,"
        "gratka mieszkania zawiercie,"
        "morizon mieszkania zawiercie,"
        "nieruchomosci-online mieszkanie sprzedaz zawiercie"
    )
    property_api_url: str = "http://localhost:8000"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
