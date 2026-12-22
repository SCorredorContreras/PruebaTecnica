from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, StringConstraints

from app.data import load_availability
from app.llm.client import LlmClient, LlmRequestError, get_llm_client
from app.services.chat import NoModelAvailableError, answer_question

MAX_MESSAGE_LENGTH = 500
MAX_HISTORY_MESSAGES = 10
MAX_HISTORY_CONTENT_LENGTH = 4_000

router = APIRouter(prefix="/api")


class HistoryMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=MAX_HISTORY_CONTENT_LENGTH)


class ChatRequest(BaseModel):
    message: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=MAX_MESSAGE_LENGTH)
    ]
    history: list[HistoryMessage] = Field(default=[], max_length=MAX_HISTORY_MESSAGES)


class Source(BaseModel):
    tool: str
    arguments: dict[str, Any]
    result: dict[str, Any]


class ChatResponse(BaseModel):
    answer: str
    sources: list[Source]


@router.post("/chat")
def post_chat(request: ChatRequest, llm: Annotated[LlmClient, Depends(get_llm_client)]) -> ChatResponse:
    history = [message.model_dump() for message in request.history]
    try:
        return ChatResponse(**answer_question(llm, load_availability(), request.message, history))
    except NoModelAvailableError as error:
        raise HTTPException(503, "Ningún modelo está disponible ahora. Intenta en unos minutos.") from error
    except LlmRequestError as error:
        raise HTTPException(503, "El proveedor del modelo rechazó la petición. Revisa la configuración.") from error
