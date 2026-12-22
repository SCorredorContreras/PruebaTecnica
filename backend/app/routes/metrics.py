from enum import IntEnum
from typing import Annotated

import pandas as pd
from fastapi import APIRouter, Depends, HTTPException
from pydantic import NaiveDatetime

from app.data import load_availability
from app.services import availability

router = APIRouter(prefix="/api")

class DropPct(IntEnum):
    """Sensibilidad de la alarma: caída mínima frente a lo esperado, en %."""

    HIGH = 20
    MEDIUM = 25
    NORMAL = 30


Data = Annotated[pd.DataFrame, Depends(load_availability)]


def get_time_range(
    data: Data, start: NaiveDatetime | None = None, end: NaiveDatetime | None = None
) -> tuple[pd.Timestamp, pd.Timestamp]:
    """Rango pedido, en hora de Colombia; sin start o end usa el límite de los datos."""
    range_start = pd.Timestamp(start or data["timestamp"].min())
    range_end = pd.Timestamp(end or data["timestamp"].max())
    if range_start > range_end:
        raise HTTPException(422, f"start ({range_start}) no puede ser posterior a end ({range_end})")
    return range_start, range_end


TimeRange = Annotated[tuple[pd.Timestamp, pd.Timestamp], Depends(get_time_range)]


@router.get("/summary")
def get_summary(data: Data, time_range: TimeRange):
    return availability.summarize(data, *time_range)


@router.get("/series")
def get_series(data: Data, time_range: TimeRange):
    return availability.build_series(data, *time_range)


@router.get("/incidents")
def get_incidents(data: Data, drop_pct: DropPct = DropPct.NORMAL):
    return availability.find_incidents(data, threshold=1 - drop_pct / 100)


@router.get("/coverage")
def get_coverage(data: Data):
    return availability.get_coverage(data)
