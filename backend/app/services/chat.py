import json
from typing import Any

import pandas as pd

from app.llm.client import LlmClient, ModelUnavailableError
from app.llm.prompt import SYSTEM_PROMPT
from app.services.chat_tools import TOOL_SCHEMAS, ToolError, run_tool

MAX_ROUNDS = 5
UNFINISHED_ANSWER = "No pude completar la consulta. Intenta con una pregunta más concreta."


class NoModelAvailableError(Exception):
    pass


def answer_question(
    llm: LlmClient, data: pd.DataFrame, message: str, history: list[dict[str, str]]
) -> dict[str, Any]:
    """Prueba los modelos en orden; cada uno empieza la conversación desde cero."""
    conversation = [
        {"role": "system", "content": SYSTEM_PROMPT},
        *history,
        {"role": "user", "content": message},
    ]
    for model in llm.models:
        try:
            return _converse(llm, model, data, list(conversation))
        except ModelUnavailableError:
            continue
    raise NoModelAvailableError


def _converse(llm: LlmClient, model: str, data: pd.DataFrame, messages: list[dict[str, Any]]) -> dict[str, Any]:
    sources: list[dict[str, Any]] = []
    for _ in range(MAX_ROUNDS):
        reply = llm.complete(model, messages, TOOL_SCHEMAS)
        tool_calls = reply.get("tool_calls")
        if not tool_calls:
            return {"answer": reply.get("content") or UNFINISHED_ANSWER, "sources": sources}
        messages.append(reply)
        for call in tool_calls:
            result = _execute(call["function"], data, sources)
            messages.append(
                {"role": "tool", "tool_call_id": call["id"], "content": json.dumps(result, ensure_ascii=False)}
            )
    return {"answer": UNFINISHED_ANSWER, "sources": sources}


def _execute(function: dict[str, str], data: pd.DataFrame, sources: list[dict[str, Any]]) -> dict[str, Any]:
    """Ejecuta la herramienta y la anota en sources; un error vuelve al modelo como resultado."""
    try:
        arguments = json.loads(function["arguments"] or "{}")
        result = run_tool(function["name"], arguments, data)
    except json.JSONDecodeError:
        return {"status": "error", "message": "Los argumentos no son JSON válido"}
    except ToolError as error:
        return {"status": "error", "message": str(error)}
    sources.append({"tool": function["name"], "arguments": arguments, "result": result})
    return result
