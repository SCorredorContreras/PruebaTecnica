"""Convierte los CSV de Archivo/ en data/availability.csv. Uso: uv run python -m scripts.build_dataset"""

import csv
from dataclasses import dataclass
from pathlib import Path

import pandas as pd

from app.services.availability import MAX_SAMPLE_INTERVAL

BACKEND_DIR = Path(__file__).resolve().parents[1]
RAW_DIR = BACKEND_DIR.parent / "Archivo"
OUTPUT_FILE = BACKEND_DIR / "data" / "availability.csv"
METADATA_COLUMNS = 4
# El desfase va literal: un timestamp en otra zona horaria hace fallar la lectura.
RAW_TIMESTAMP_FORMAT = "%a %b %d %Y %H:%M:%S GMT-0500 (hora estándar de Colombia)"


@dataclass(frozen=True)
class Report:
    files: int
    unique_timestamps: int
    repeated_rows: int
    removed_zeros: list[pd.Timestamp]


def read_raw_file(path: Path) -> pd.DataFrame:
    with path.open(encoding="utf-8", newline="") as file:
        rows = list(csv.reader(file))
    if len(rows) != 2 or len(rows[0]) != len(rows[1]):
        raise ValueError(f"{path.name}: se esperaba un encabezado y 1 fila de datos del mismo ancho")
    header, values = rows
    return pd.DataFrame({
        "timestamp": pd.to_datetime(header[METADATA_COLUMNS:], format=RAW_TIMESTAMP_FORMAT),
        "value": [int(value) for value in values[METADATA_COLUMNS:]],
    })


def deduplicate(rows: pd.DataFrame) -> pd.DataFrame:
    distinct = rows.drop_duplicates()
    conflicts = distinct.loc[distinct["timestamp"].duplicated(), "timestamp"]
    if not conflicts.empty:
        raise ValueError(f"{len(conflicts)} timestamps con valores distintos; el primero: {conflicts.min()}")
    return distinct.sort_values("timestamp", ignore_index=True)


def find_zeros_next_to_gaps(data: pd.DataFrame) -> list[pd.Timestamp]:
    """Ceros de arranque o cierre del monitoreo. Un 0 entre datos continuos no cuenta: sería una caída real."""
    timestamps = data["timestamp"]
    after_gap = timestamps.diff() > MAX_SAMPLE_INTERVAL
    before_gap = after_gap.shift(-1, fill_value=False)
    return timestamps[(data["value"] == 0) & (after_gap | before_gap)].tolist()


def build_dataset(raw_dir: Path) -> tuple[pd.DataFrame, Report]:
    paths = sorted(raw_dir.glob("*.csv"))
    if not paths:
        raise FileNotFoundError(f"No hay CSV en {raw_dir}")
    rows = pd.concat([read_raw_file(path) for path in paths], ignore_index=True)
    unique = deduplicate(rows)
    zeros = find_zeros_next_to_gaps(unique)
    data = unique[~unique["timestamp"].isin(zeros)].reset_index(drop=True)
    return data, Report(len(paths), len(unique), len(rows) - len(unique), zeros)


def main() -> None:
    data, report = build_dataset(RAW_DIR)
    data.to_csv(OUTPUT_FILE, index=False, lineterminator="\n")
    print(f"Archivos leídos:      {report.files}")
    print(f"Timestamps únicos:    {report.unique_timestamps}")
    print(f"Filas repetidas:      {report.repeated_rows}")
    print("Conflictos:           0")
    print(f"Ceros eliminados:     {len(report.removed_zeros)}")
    for moment in report.removed_zeros:
        print(f"                      {moment}")
    print(f"Filas finales:        {len(data)}")
    print(f"Rango:                {data['timestamp'].min()} a {data['timestamp'].max()}")
    print(f"Escrito en:           {OUTPUT_FILE}")


if __name__ == "__main__":
    main()
