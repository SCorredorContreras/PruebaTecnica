"""Convierte los CSV de Archivo/ en data/availability.csv. Uso: uv run python -m scripts.build_dataset"""

import csv
from dataclasses import dataclass
from pathlib import Path

import pandas as pd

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


def build_dataset(raw_dir: Path) -> tuple[pd.DataFrame, Report]:
    paths = sorted(raw_dir.glob("*.csv"))
    if not paths:
        raise FileNotFoundError(f"No hay CSV en {raw_dir}")
    rows = pd.concat([read_raw_file(path) for path in paths], ignore_index=True)
    data = deduplicate(rows)
    return data, Report(len(paths), len(data), len(rows) - len(data))


def main() -> None:
    data, report = build_dataset(RAW_DIR)
    data.to_csv(OUTPUT_FILE, index=False, lineterminator="\n")
    print(f"Archivos leídos:      {report.files}")
    print(f"Timestamps únicos:    {report.unique_timestamps}")
    print(f"Filas repetidas:      {report.repeated_rows}")
    print("Conflictos:           0")
    print(f"Rango:                {data['timestamp'].min()} a {data['timestamp'].max()}")
    print(f"Escrito en:           {OUTPUT_FILE}")


if __name__ == "__main__":
    main()
