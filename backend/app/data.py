from functools import lru_cache
from pathlib import Path

import pandas as pd

AVAILABILITY_FILE = Path(__file__).resolve().parents[1] / "data" / "availability.csv"


@lru_cache(maxsize=1)
def load_availability() -> pd.DataFrame:
    return pd.read_csv(AVAILABILITY_FILE, parse_dates=["timestamp"])
