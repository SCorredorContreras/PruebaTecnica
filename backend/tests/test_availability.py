from datetime import date

import pandas as pd
import pytest

from app.services.availability import (
    compare_days,
    expected_curve,
    find_gaps,
    find_incidents,
    summarize,
)
from scripts.build_dataset import OUTPUT_FILE


@pytest.fixture(scope="module")
def data():
    return pd.read_csv(OUTPUT_FILE, parse_dates=["timestamp"])


def series(points: dict[str, int]) -> pd.DataFrame:
    return pd.DataFrame({"timestamp": pd.to_datetime(list(points)), "value": list(points.values())})


def test_summarize_finds_global_maximum(data):
    summary = summarize(data, data["timestamp"].min(), data["timestamp"].max())

    assert summary.count == 67_135
    assert summary.maximum == 6_198_472
    assert summary.maximum_at == pd.Timestamp("2026-02-06 16:01:10")


def test_summarize_small_range():
    data = series({"2026-02-01 10:00:00": 1, "2026-02-01 10:00:10": 2, "2026-02-01 10:00:20": 9})

    summary = summarize(data, pd.Timestamp("2026-02-01 10:00"), pd.Timestamp("2026-02-01 10:01"))

    assert (summary.minimum, summary.maximum, summary.mean, summary.median) == (1, 9, 4, 2)
    assert summary.minimum_at == pd.Timestamp("2026-02-01 10:00:00")


def test_range_without_data_is_explicitly_empty(data):
    summary = summarize(data, pd.Timestamp("2030-01-01"), pd.Timestamp("2030-01-02"))
    comparison = compare_days(data, date(2030, 1, 1), date(2030, 1, 2))

    assert summary.count == 0
    assert summary.maximum is None
    assert comparison.common_minutes == 0
    assert comparison.difference_pct is None


def test_compare_days_uses_only_common_minutes():
    data = series({
        "2026-02-01 10:00:00": 100,
        "2026-02-01 10:01:00": 9_999,
        "2026-02-02 10:00:00": 150,
        "2026-02-02 10:02:00": 9_999,
    })

    comparison = compare_days(data, date(2026, 2, 1), date(2026, 2, 2))

    assert comparison.common_minutes == 1
    assert (comparison.mean_a, comparison.mean_b) == (100, 150)
    assert comparison.difference_pct == 50


def test_expected_curve_excludes_the_day_itself():
    data = series({
        "2026-02-01 10:00:00": 10,
        "2026-02-02 10:00:00": 20,
        "2026-02-03 10:00:00": 9_999,
    })

    assert expected_curve(data, date(2026, 2, 3)).to_dict() == {"10:00": 15}


def test_find_gaps(data):
    gaps = find_gaps(data)

    assert len(gaps) == 17
    assert (pd.Timestamp("2026-02-08 19:00:00"), pd.Timestamp("2026-02-08 19:59:40")) in [
        (gap.start, gap.end) for gap in gaps
    ]


def test_find_incidents(data):
    incidents = find_incidents(data)

    assert [(incident.start, incident.end) for incident in incidents] == [
        (pd.Timestamp("2026-02-08 18:32"), pd.Timestamp("2026-02-08 18:39")),
        (pd.Timestamp("2026-02-10 15:27"), pd.Timestamp("2026-02-10 16:38")),
    ]
    assert incidents[0].worst_ratio == pytest.approx(0.45, abs=0.01)
    assert incidents[1].worst_ratio == pytest.approx(0.29, abs=0.01)


@pytest.mark.parametrize(
    ("low_minutes", "expected"),
    [
        ([*range(0, 5), *range(10, 15)], [("10:00", "10:14")]),  # 5 min de separación: se unen
        ([*range(0, 5), *range(11, 16)], [("10:00", "10:04"), ("10:11", "10:15")]),  # 6 min: no
        ([*range(0, 4)], []),  # 4 min: no llega a incidente
    ],
)
def test_incident_duration_and_merge_limits(low_minutes, expected):
    points = {f"2026-02-0{day} 10:{minute:02}:00": 100 for day in (1, 2, 3) for minute in range(30)}
    points |= {f"2026-02-03 10:{minute:02}:00": 50 for minute in low_minutes}

    incidents = find_incidents(series(points))

    assert [(f"{i.start:%H:%M}", f"{i.end:%H:%M}") for i in incidents] == expected
