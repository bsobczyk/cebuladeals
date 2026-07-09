from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Konfiguracja serwisu — zmienne środowiskowe mają pierwszeństwo przed plikiem .env."""

    database_url: str = (
        "postgresql+asyncpg://cebula:cebula_dev@localhost:5432/cebuladeals"
    )
    api_title: str = "CebulaDeals — Property Service"
    api_version: str = "0.1.0"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
