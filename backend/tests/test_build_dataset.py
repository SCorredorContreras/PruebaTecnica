import pandas as pd
import pytest

from scripts.build_dataset import OUTPUT_FILE, RAW_DIR, build_dataset, deduplicate, find_zeros_next_to_gaps


@pytest.fixture(scope="module")
def result():
    return build_dataset(RAW_DIR)


def test_report_matches_raw_files(result):
    data, report = result

    assert report.files == 201
    assert report.unique_timestamps == 67_141
    assert report.repeated_rows == 1_987
    assert len(report.removed_zeros) == 6
    assert len(data) == 67_135


def test_dataset_is_sorted_and_unique(result):
    data, _ = result

    assert data["timestamp"].is_monotonic_increasing
    assert data["timestamp"].is_unique


def test_committed_csv_is_up_to_date(result):
    data, _ = result

    saved = pd.read_csv(OUTPUT_FILE, parse_dates=["timestamp"])

    assert saved["timestamp"].tolist() == data["timestamp"].tolist()
    assert saved["value"].tolist() == data["value"].tolist()


def test_conflicting_repeated_timestamp_fails():
    moment = pd.Timestamp("2026-02-01 10:00:00")
    rows = pd.DataFrame({"timestamp": [moment, moment], "value": [1, 2]})

    with pytest.raises(ValueError, match="2026-02-01 10:00:00"):
        deduplicate(rows)


def test_only_zeros_next_to_a_gap_are_found():
    data = pd.DataFrame({
        "timestamp": pd.to_datetime([
            "2026-02-01 10:00:00",
            "2026-02-01 10:00:10",  # en medio de datos continuos: sería una caída real
            "2026-02-01 10:00:20",
            "2026-02-01 10:00:30",  # justo antes del hueco
            "2026-02-01 12:00:00",  # justo después del hueco
            "2026-02-01 12:00:10",  # ya no toca el hueco
        ]),
        "value": [5, 0, 5, 0, 0, 0],
    })

    zeros = find_zeros_next_to_gaps(data)

    assert [f"{moment:%H:%M:%S}" for moment in zeros] == ["10:00:30", "12:00:00"]
