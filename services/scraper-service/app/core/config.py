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
        "nieruchomosci-online mieszkanie sprzedaz dabrowa-gornicza"
    )
    property_api_url: str = "http://localhost:8000"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
