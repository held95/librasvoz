"""Application configuration via Pydantic Settings."""
from functools import lru_cache
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # Environment
    app_env: Literal["development", "production", "test"] = "development"

    # CORS
    cors_origins: str = "http://localhost:3000"

    # API Keys
    anthropic_api_key: str = ""
    groq_api_key: str = ""

    # Whisper
    whisper_model_size: Literal["tiny", "base", "small", "medium", "large"] = "base"

    # VLibras
    vlibras_api_url: str = "https://vlibras.gov.br/api"

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",")]

    @property
    def is_production(self) -> bool:
        return self.app_env == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()
