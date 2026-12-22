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
FINE_INTERVAL = "1min"
COARSE_INTERVAL = "15min"
FINE_INTERVAL_MAX_RANGE = pd.Timedelta(days=1)
# Un día es incompleto si midió menos de esta parte de los minutos del día más medido.
COMPLETE_DAY_MIN_SHARE = 0.97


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
    drop_pct: float  # caída frente a lo esperado en el peor minuto
    duration_minutes: int


@dataclass(frozen=True)
class Gap:
    start: pd.Timestamp  # último dato antes del hueco
    end: pd.Timestamp  # primer dato después del hueco


@dataclass(frozen=True)
class Coverage:
    first: pd.Timestamp
    last: pd.Timestamp
    gaps: list[Gap]


@dataclass(frozen=True)
class SeriesPoint:
    timestamp: pd.Timestamp
    value: float | None
    expected: float | None


@dataclass(frozen=True)
class ExpectedComparison:
    expected_mean: float | None = None
    difference_pct: float | None = None


@dataclass(frozen=True)
class RankedDay:
    period: str  # "2026-02-01"
    mean: float
    measured_minutes: int
    incomplete: bool


@dataclass(frozen=True)
class RankedHour:
    period: str  # "15:00"
    median: float
    measured_minutes: int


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


def _difference_pct(value: float, reference: float) -> float | None:
    return (value / reference - 1) * 100 if reference else None


def compare_days(data: pd.DataFrame, day_a: date, day_b: date) -> DayComparison:
    """difference_pct es el cambio de day_b respecto a day_a."""
    common = _medians_by_minute(data).reindex(columns=[day_a, day_b]).dropna()
    if common.empty:
        return DayComparison(common_minutes=0)
    mean_a, mean_b = (float(mean) for mean in common.mean())
    return DayComparison(len(common), mean_a, mean_b, _difference_pct(mean_b, mean_a))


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


def find_incidents(data: pd.DataFrame, threshold: float = INCIDENT_THRESHOLD) -> list[Incident]:
    """threshold es la parte de lo esperado por debajo de la cual un minuto cuenta como caída."""
    medians = _medians_by_minute(data)
    incidents = []
    for day in medians.columns:
        ratio = (medians[day] / _expected_from(medians, day)).loc[INCIDENT_DAY_START:].dropna()
        ratio.index = pd.to_datetime(f"{day} " + ratio.index)
        for start, end in _low_runs(ratio.index[ratio < threshold]):
            affected = ratio.loc[start:end]
            worst_ratio = float(affected.min())
            incidents.append(
                Incident(
                    start=start,
                    end=end,
                    worst_at=affected.idxmin(),
                    worst_ratio=worst_ratio,
                    drop_pct=(1 - worst_ratio) * 100,
                    duration_minutes=int((end - start) / ONE_MINUTE) + 1,
                )
            )
    return incidents


def find_gaps(data: pd.DataFrame) -> list[Gap]:
    timestamps = data["timestamp"]
    after_gap = timestamps.diff() > MAX_SAMPLE_INTERVAL
    return [Gap(start, end) for start, end in zip(timestamps.shift()[after_gap], timestamps[after_gap])]


def get_coverage(data: pd.DataFrame) -> Coverage:
    return Coverage(data["timestamp"].min(), data["timestamp"].max(), find_gaps(data))


def _minutes_with_expected(data: pd.DataFrame, start: pd.Timestamp, end: pd.Timestamp) -> pd.DataFrame:
    """Columnas value y expected por minuto; NaN sin datos. Se recorta al periodo con datos."""
    first = max(start, data["timestamp"].min()).floor(FINE_INTERVAL)
    last = min(end, data["timestamp"].max()).floor(FINE_INTERVAL)
    minutes = pd.date_range(first, last, freq=FINE_INTERVAL)
    medians = _medians_by_minute(data)
    expected = pd.DataFrame({day: _expected_from(medians, day) for day in medians.columns})
    keys = pd.MultiIndex.from_arrays([minutes.strftime("%H:%M"), minutes.date])
    return pd.DataFrame(
        {
            "value": medians.stack().reindex(keys).to_numpy(),
            "expected": expected.stack().reindex(keys).to_numpy(),
        },
        index=minutes,
    )


def build_series(data: pd.DataFrame, start: pd.Timestamp, end: pd.Timestamp) -> list[SeriesPoint]:
    """Puntos cada minuto si el rango es de 1 día o menos; si es mayor, promedios cada 15 min."""
    minutes = _minutes_with_expected(data, start, end)
    if minutes.empty:
        return []
    interval = FINE_INTERVAL if end - start <= FINE_INTERVAL_MAX_RANGE else COARSE_INTERVAL
    points = minutes.resample(interval).mean()
    return [
        SeriesPoint(row.Index, *(None if pd.isna(number) else float(number) for number in (row.value, row.expected)))
        for row in points.itertuples()
    ]


def compare_to_expected(data: pd.DataFrame, start: pd.Timestamp, end: pd.Timestamp) -> ExpectedComparison:
    """Compara lo medido con lo esperado, solo en los minutos que tienen ambos."""
    minutes = _minutes_with_expected(data, start, end).dropna()
    if minutes.empty:
        return ExpectedComparison()
    expected_mean = float(minutes["expected"].mean())
    return ExpectedComparison(expected_mean, _difference_pct(float(minutes["value"].mean()), expected_mean))


def rank_days(data: pd.DataFrame) -> list[RankedDay]:
    """Días completos de mayor a menor promedio; los incompletos van al final porque no son comparables."""
    medians = _medians_by_minute(data)
    stats = pd.DataFrame({"mean": medians.mean(), "minutes": medians.count()})
    stats["incomplete"] = stats["minutes"] < stats["minutes"].max() * COMPLETE_DAY_MIN_SHARE
    stats = stats.sort_values(["incomplete", "mean"], ascending=[True, False])
    return [
        RankedDay(str(row.Index), float(row.mean), int(row.minutes), bool(row.incomplete))
        for row in stats.itertuples()
    ]


def rank_hours(data: pd.DataFrame) -> list[RankedHour]:
    """Horas del día de mayor a menor mediana."""
    medians = _medians_by_minute(data).stack().dropna()
    hours = medians.index.get_level_values("minute").str[:2] + ":00"
    # Mediana y no promedio: un solo incidente hunde el promedio de su hora y desplaza la hora pico.
    stats = medians.groupby(hours).agg(["median", "size"]).sort_values("median", ascending=False)
    return [RankedHour(hour, float(median), int(size)) for hour, median, size in stats.itertuples()]
