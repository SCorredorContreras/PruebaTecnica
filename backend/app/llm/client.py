import logging
from typing import Any, Protocol

import openai
from fastapi import HTTPException

from app.config import Settings, settings

logger = logging.getLogger(__name__)
MILLISECONDS_PER_SECOND = 1000


class ModelUnavailableError(Exception):
    """El modelo no respondió (timeout, 429 o 5xx); se puede probar con otro."""


class LlmRequestError(Exception):
    """El proveedor rechazó la petición; cambiar de modelo no lo arregla."""


class LlmClient(Protocol):
    models: list[str]

    def complete(self, model: str, messages: list[dict[str, Any]], tools: list[dict[str, Any]]) -> dict[str, Any]:
        """Devuelve el mensaje del asistente completo, listo para reenviarse."""
        ...


class OpenAiLlmClient:
    def __init__(self, config: Settings):
        self.models = config.llm_models
        self._options = {"reasoning_effort": config.llm_reasoning_effort} if config.llm_reasoning_effort else {}
        self._client = openai.OpenAI(
            api_key=config.llm_api_key.get_secret_value(),
            base_url=config.llm_base_url,
            timeout=config.llm_timeout_ms / MILLISECONDS_PER_SECOND,
            max_retries=0,  # ante un fallo se pasa al siguiente modelo
        )

    def complete(self, model: str, messages: list[dict[str, Any]], tools: list[dict[str, Any]]) -> dict[str, Any]:
        try:
            completion = self._client.chat.completions.create(
                model=model, messages=messages, tools=tools, **self._options
            )
        except (openai.APIConnectionError, openai.RateLimitError, openai.InternalServerError) as error:
            # Solo el tipo: el mensaje del proveedor podría incluir datos de la petición.
            logger.warning("Modelo %s no disponible: %s", model, type(error).__name__)
            raise ModelUnavailableError(model) from error
        except openai.APIError as error:
            logger.error("El proveedor rechazó la petición a %s: %s", model, type(error).__name__)
            raise LlmRequestError(model) from error
        if not completion.choices:
            logger.warning("Modelo %s respondió sin contenido", model)
            raise ModelUnavailableError(model)
        # model_dump conserva campos ajenos a OpenAI, como extra_content con la firma de Gemini.
        return completion.choices[0].message.model_dump(exclude_none=True)


def get_llm_client() -> LlmClient:
    required = {
        "LLM_API_KEY": settings.llm_api_key,
        "LLM_BASE_URL": settings.llm_base_url,
        "LLM_MODEL": settings.llm_models,
    }
    missing = [name for name, value in required.items() if not value]
    if missing:
        raise HTTPException(503, f"El chat no está configurado. Falta: {', '.join(missing)}")
    return OpenAiLlmClient(settings)
