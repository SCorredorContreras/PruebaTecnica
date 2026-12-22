from pathlib import Path

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    # El .env de la raíz solo existe en local; en Vercel mandan las variables del proyecto.
    model_config = SettingsConfigDict(env_file=ROOT_ENV_FILE, env_ignore_empty=True, extra="ignore")

    app_title: str = "Store Availability API"

    llm_base_url: str | None = None
    llm_api_key: SecretStr | None = None
    llm_model: str | None = None
    llm_fallback_models: str = ""
    llm_reasoning_effort: str | None = None
    llm_timeout_ms: int = 30_000

    @property
    def llm_models(self) -> list[str]:
        """Modelo principal y respaldos, en orden de uso."""
        names = [self.llm_model or "", *self.llm_fallback_models.split(",")]
        return [name.strip() for name in names if name.strip()]


settings = Settings()
