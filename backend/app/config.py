from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    # El .env de la raíz solo existe en local; en Vercel mandan las variables del proyecto.
    model_config = SettingsConfigDict(env_file=ROOT_ENV_FILE, extra="ignore")

    app_title: str = "Store Availability API"


settings = Settings()
