"""Métricas sobre un DataFrame (timestamp, value) ordenado, en hora de Colombia."""

from dataclasses import dataclass
from datetime import date

import pandas as pd

INCIDENT_THRESHOLD = 0.70
INCIDENT_MIN_MINUTES = 5
INCIDENT_MERGE_MINUTES = 5
INCIDENT_DAY_START = "09:00"
MAX_SAMPLE_INTERVAL = pd.Timedelta(seconds=10)
ONE_MINUTE = pd.Timedelta(minutes=1)


@dataclass(frozen=True)
class Summary:
    count: int
    minimum: int | None = None
    minimum_at: pd.Timestamp | None = None
    maximum: int | None = None
    maximum_at: pd.Timestamp | None = None
    mean: float | None = None
    median: float | None = None


@dataclass(frozen=True)
class DayComparison:
    common_minutes: int
    mean_a: float | None = None
    mean_b: float | None = None
    difference_pct: float | None = None


@dataclass(frozen=True)
class Incident:
    start: pd.Timestamp
    end: pd.Timestamp  # último minuto afectado, inclusive
    worst_at: pd.Timestamp
    worst_ratio: float


@dataclass(frozen=True)
class Gap:
    start: pd.Timestamp  # último dato antes del hueco
    end: pd.Timestamp  # primer dato después del hueco


def summarize(data: pd.DataFrame, start: pd.Timestamp, end: pd.Timestamp) -> Summary:
    """Resume el rango [start, end], ambos inclusive. Si hay empates, da la primera fecha."""
    selected = data[data["timestamp"].between(start, end)]
    if selected.empty:
        return Summary(count=0)
    values = selected.set_index("timestamp")["value"]
    return Summary(
        count=len(values),
        minimum=int(values.min()),
        minimum_at=values.idxmin(),
        maximum=int(values.max()),
        maximum_at=values.idxmax(),
        mean=float(values.mean()),
        median=float(values.median()),
    )


def _medians_by_minute(data: pd.DataFrame) -> pd.DataFrame:
    """Una fila por minuto "HH:MM" y una columna por día; NaN donde no hay datos."""
    timestamps = data["timestamp"]
    return (
        data["value"]
        .groupby([timestamps.dt.strftime("%H:%M").rename("minute"), timestamps.dt.date.rename("day")])
        .median()
        .unstack("day")
    )


def _expected_from(medians: pd.DataFrame, day: date) -> pd.Series:
    return medians.drop(columns=day, errors="ignore").median(axis="columns").dropna()


def compare_days(data: pd.DataFrame, day_a: date, day_b: date) -> DayComparison:
    """difference_pct es el cambio de day_b respecto a day_a."""
    common = _medians_by_minute(data).reindex(columns=[day_a, day_b]).dropna()
    if common.empty:
        return DayComparison(common_minutes=0)
    mean_a, mean_b = (float(mean) for mean in common.mean())
    difference_pct = (mean_b / mean_a - 1) * 100 if mean_a else None
    return DayComparison(len(common), mean_a, mean_b, difference_pct)


def expected_curve(data: pd.DataFrame, day: date) -> pd.Series:
    """Mediana por minuto del día ("HH:MM") de todos los días menos `day`."""
    return _expected_from(_medians_by_minute(data), day)


def _low_runs(low_minutes: pd.DatetimeIndex) -> list[tuple[pd.Timestamp, pd.Timestamp]]:
    """Tramos de minutos consecutivos con la duración mínima, ya unidos los cercanos."""
    minutes = low_minutes.to_series()
    run_ids = (minutes.diff() != ONE_MINUTE).cumsum()
    merged: list[tuple[pd.Timestamp, pd.Timestamp]] = []
    for _, run in minutes.groupby(run_ids):
        if len(run) < INCIDENT_MIN_MINUTES:
            continue
        start, end = run.iloc[0], run.iloc[-1]
        if merged and start - merged[-1][1] - ONE_MINUTE <= INCIDENT_MERGE_MINUTES * ONE_MINUTE:
            start = merged.pop()[0]
        merged.append((start, end))
    return merged


def find_incidents(data: pd.DataFrame) -> list[Incident]:
    medians = _medians_by_minute(data)
    incidents = []
    for day in medians.columns:
        ratio = (medians[day] / _expected_from(medians, day)).loc[INCIDENT_DAY_START:].dropna()
        ratio.index = pd.to_datetime(f"{day} " + ratio.index)
        for start, end in _low_runs(ratio.index[ratio < INCIDENT_THRESHOLD]):
            affected = ratio.loc[start:end]
            incidents.append(Incident(start, end, affected.idxmin(), float(affected.min())))
    return incidents


def find_gaps(data: pd.DataFrame) -> list[Gap]:
    timestamps = data["timestamp"]
    after_gap = timestamps.diff() > MAX_SAMPLE_INTERVAL
    return [Gap(start, end) for start, end in zip(timestamps.shift()[after_gap], timestamps[after_gap])]
