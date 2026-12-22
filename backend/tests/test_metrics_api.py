import pytest
from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def get(path: str, **params):
    response = client.get(path, params=params)
    assert response.status_code == 200, response.text
    return response.json()


def test_summary_uses_full_range_by_default():
    summary = get("/api/summary")

    assert summary["count"] == 67_135
    assert summary["maximum"] == 6_198_472
    assert summary["maximum_at"] == "2026-02-06T16:01:10"


def test_summary_without_data_is_empty():
    summary = get("/api/summary", start="2026-02-05T03:00:00", end="2026-02-05T03:30:00")

    assert summary["count"] == 0
    assert summary["maximum"] is None


@pytest.mark.parametrize("path", ["/api/summary", "/api/series"])
def test_inverted_range_is_rejected(path):
    response = client.get(path, params={"start": "2026-02-06T00:00:00", "end": "2026-02-05T00:00:00"})

    assert response.status_code == 422
    assert "start" in response.json()["detail"]


def test_series_of_one_day_or_less_has_one_minute_interval():
    points = get("/api/series", start="2026-02-08T18:58:00", end="2026-02-08T20:01:00")

    assert [point["timestamp"] for point in points[:2]] == ["2026-02-08T18:58:00", "2026-02-08T18:59:00"]
    assert len(points) == 64
    values = {point["timestamp"][11:16]: point["value"] for point in points}
    assert values["19:00"] is not None
    assert values["19:30"] is None
    assert values["20:00"] is not None
    assert all(point["expected"] is not None for point in points)


def test_long_series_has_fifteen_minute_interval():
    points = get("/api/series")

    assert points[0]["timestamp"] == "2026-02-01T06:00:00"
    assert points[1]["timestamp"] == "2026-02-01T06:15:00"
    assert points[-1]["timestamp"] == "2026-02-11T15:00:00"


def test_series_outside_the_data_is_empty():
    assert get("/api/series", start="1900-01-01T00:00:00", end="1950-01-01T00:00:00") == []
    assert len(get("/api/series", start="1900-01-01T00:00:00", end="2100-01-01T00:00:00")) < 1_100


def test_incidents():
    incidents = get("/api/incidents")

    assert [incident["start"] for incident in incidents] == ["2026-02-08T18:32:00", "2026-02-10T15:27:00"]
    assert incidents[1]["drop_pct"] == pytest.approx(71, abs=1)
    assert incidents[1]["duration_minutes"] == 72


@pytest.mark.parametrize(("drop_pct", "count"), [(20, 16), (25, 9), (30, 2)])
def test_incidents_by_sensitivity(drop_pct, count):
    assert len(get("/api/incidents", drop_pct=drop_pct)) == count


def test_normal_sensitivity_is_the_default():
    assert get("/api/incidents", drop_pct=30) == get("/api/incidents")


@pytest.mark.parametrize("drop_pct", ["40", "0", "abc"])
def test_unknown_sensitivity_is_rejected(drop_pct):
    assert client.get("/api/incidents", params={"drop_pct": drop_pct}).status_code == 422


def test_coverage():
    coverage = get("/api/coverage")

    assert coverage["first"] == "2026-02-01T06:11:20"
    assert coverage["last"] == "2026-02-11T15:00:00"
    assert len(coverage["gaps"]) == 17
