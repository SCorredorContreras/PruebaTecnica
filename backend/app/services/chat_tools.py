"""Herramientas del chat: validan argumentos y delegan el cálculo en availability."""

from collections.abc import Callable
from dataclasses import asdict, dataclass
from datetime import date
from typing import Any, Literal

import pandas as pd
from fastapi.encoders import jsonable_encoder
from pydantic import BaseModel, ConfigDict, Field, NaiveDatetime, ValidationError, model_validator

from app.services import availability

# Decimales según el final del nombre del campo; las demás cifras son tiendas y van enteras.
DECIMALS_BY_SUFFIX = {"_pct": 1, "_ratio": 2}


class ToolError(Exception):
    """Llamada inválida; el mensaje se devuelve al modelo para que la corrija."""


class NoArguments(BaseModel):
    model_config = ConfigDict(extra="forbid")


class RangeArguments(NoArguments):
    start: NaiveDatetime = Field(description="Inicio, hora de Colombia, ej. 2026-02-05T00:00:00")
    end: NaiveDatetime = Field(description="Fin inclusive. Un día completo termina en T23:59:59")

    @model_validator(mode="after")
    def check_order(self):
        if self.start > self.end:
            raise ValueError("start debe ser anterior o igual a end")
        return self


class CompareDaysArguments(NoArguments):
    day_a: date = Field(description="Día de referencia, ej. 2026-02-09")
    day_b: date = Field(description="Día que se compara con day_a, ej. 2026-02-10")


class RankPeriodsArguments(NoArguments):
    by: Literal["day", "hour"] = Field(description="day: por fecha. hour: por hora del día")


def _describe_range(data: pd.DataFrame, arguments: RangeArguments) -> dict[str, Any]:
    start, end = pd.Timestamp(arguments.start), pd.Timestamp(arguments.end)
    summary = availability.summarize(data, start, end)
    if summary.count == 0:
        coverage = availability.get_coverage(data)
        gap = next((gap for gap in coverage.gaps if gap.start <= start and end <= gap.end), None)
        return {
            "status": "no_data",
            "gap": gap,
            "available_from": coverage.first,
            "available_to": coverage.last,
        }
    comparison = availability.compare_to_expected(data, start, end)
    return {"status": "ok", **asdict(summary), **asdict(comparison)}


def _compare_days(data: pd.DataFrame, arguments: CompareDaysArguments) -> dict[str, Any]:
    comparison = availability.compare_days(data, arguments.day_a, arguments.day_b)
    return {"status": "ok" if comparison.common_minutes else "no_data", **asdict(comparison)}


def _list_incidents(data: pd.DataFrame, _: NoArguments) -> dict[str, Any]:
    return {"status": "ok", "incidents": availability.find_incidents(data)}


def _rank_periods(data: pd.DataFrame, arguments: RankPeriodsArguments) -> dict[str, Any]:
    rank = availability.rank_days if arguments.by == "day" else availability.rank_hours
    return {"status": "ok", "periods": rank(data)}


def _get_coverage(data: pd.DataFrame, _: NoArguments) -> dict[str, Any]:
    return {"status": "ok", **asdict(availability.get_coverage(data))}


@dataclass(frozen=True)
class Tool:
    description: str
    arguments: type[BaseModel]
    run: Callable[[pd.DataFrame, Any], dict[str, Any]]


TOOLS = {
    "describe_range": Tool(
        "Mínimo, máximo, promedio y mediana de tiendas visibles en un rango, con el promedio esperado y la "
        "diferencia %. Sirve también para un instante (start = end) o para todo el periodo.",
        RangeArguments,
        _describe_range,
    ),
    "compare_days": Tool(
        "Compara el promedio de dos días usando solo los minutos medidos en ambos. "
        "difference_pct es el cambio de day_b respecto a day_a.",
        CompareDaysArguments,
        _compare_days,
    ),
    "list_incidents": Tool(
        "Caídas anormales frente a lo esperado: inicio, fin, peor momento y drop_pct (% bajo lo esperado).",
        NoArguments,
        _list_incidents,
    ),
    "rank_periods": Tool(
        "Ordena de mayor a menor los días por promedio (mean) o las horas del día por mediana (median), con los "
        "minutos medidos. Los días con incomplete = true van al final, fuera del orden: les faltan horas y no "
        "son comparables.",
        RankPeriodsArguments,
        _rank_periods,
    ),
    "get_coverage": Tool(
        "Primer y último dato disponible y los huecos sin medición.", NoArguments, _get_coverage
    ),
}

TOOL_SCHEMAS = [
    {
        "type": "function",
        "function": {
            "name": name,
            "description": tool.description,
            "parameters": tool.arguments.model_json_schema(),
        },
    }
    for name, tool in TOOLS.items()
]


def _describe_errors(error: ValidationError) -> str:
    return "; ".join(
        f"{'.'.join(map(str, detail['loc'])) or 'argumentos'}: {detail['msg']}" for detail in error.errors()
    )


def _round_figures(value: Any, name: str = "") -> Any:
    if isinstance(value, dict):
        return {key: _round_figures(item, key) for key, item in value.items()}
    if isinstance(value, list):
        return [_round_figures(item, name) for item in value]
    if isinstance(value, float):
        decimals = next((places for suffix, places in DECIMALS_BY_SUFFIX.items() if name.endswith(suffix)), None)
        return round(value, decimals)
    return value


def run_tool(name: str, arguments: Any, data: pd.DataFrame) -> dict[str, Any]:
    tool = TOOLS.get(name)
    if tool is None:
        raise ToolError(f"La herramienta {name} no existe. Disponibles: {', '.join(TOOLS)}")
    try:
        validated = tool.arguments.model_validate(arguments)
    except ValidationError as error:
        raise ToolError(_describe_errors(error)) from error
    return _round_figures(jsonable_encoder(tool.run(data, validated)))
