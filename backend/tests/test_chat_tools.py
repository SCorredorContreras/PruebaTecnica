import pytest

from app.data import load_availability
from app.services.chat_tools import ToolError, run_tool


def run(name: str, **arguments):
    return run_tool(name, arguments, load_availability())


def test_describe_range_compares_with_expected():
    result = run("describe_range", start="2026-02-10T15:27:00", end="2026-02-10T16:38:59")

    assert result["status"] == "ok"
    assert result["difference_pct"] < -30
    assert result["expected_mean"] > result["mean"]


def test_metric_figures_have_no_decimals_and_percentages_keep_one():
    summary = run("describe_range", start="2026-02-10T00:00:00", end="2026-02-10T23:59:59")
    incidents = run("list_incidents")["incidents"]

    assert all(isinstance(summary[key], int) for key in ("mean", "median", "expected_mean"))
    assert incidents[1]["drop_pct"] == 70.6
    assert incidents[1]["worst_ratio"] == 0.29


def test_describe_range_explains_missing_data():
    result = run("describe_range", start="2026-02-05T03:00:00", end="2026-02-05T03:00:00")

    assert result["status"] == "no_data"
    assert result["gap"] == {"start": "2026-02-05T00:00:00", "end": "2026-02-05T06:11:30"}


def test_describe_range_outside_the_period_has_no_gap():
    result = run("describe_range", start="2026-03-01T00:00:00", end="2026-03-02T00:00:00")

    assert result["status"] == "no_data"
    assert result["gap"] is None
    assert result["available_to"] == "2026-02-11T15:00:00"


def test_compare_days():
    assert run("compare_days", day_a="2026-02-09", day_b="2026-02-10")["common_minutes"] > 1_000
    assert run("compare_days", day_a="2026-02-09", day_b="2026-03-10")["status"] == "no_data"


def test_rank_periods_by_day_leaves_incomplete_days_out_of_the_ranking():
    periods = run("rank_periods", by="day")["periods"]
    complete, incomplete = periods[:9], periods[9:]

    assert not any(period["incomplete"] for period in complete)
    assert complete == sorted(complete, key=lambda period: -period["mean"])
    assert complete[-1]["period"] == "2026-02-02"
    assert {period["period"] for period in incomplete} == {"2026-02-08", "2026-02-11"}
    assert all(period["incomplete"] for period in incomplete)


def test_rank_periods_by_hour_uses_the_median():
    periods = run("rank_periods", by="hour")["periods"]

    assert periods[0]["period"] == "16:00"
    assert periods == sorted(periods, key=lambda period: -period["median"])
    assert "mean" not in periods[0]


def test_rank_periods_by_hour_reports_measured_minutes():
    periods = {period["period"]: period for period in run("rank_periods", by="hour")["periods"]}

    assert "03:00" not in periods
    assert periods["00:00"]["measured_minutes"] < periods["12:00"]["measured_minutes"]


@pytest.mark.parametrize(
    ("name", "arguments"),
    [
        ("rank_periods", {"by": "store"}),
        ("compare_days", {"day_a": "ayer", "day_b": "2026-02-10"}),
        ("describe_range", {"start": "2026-02-06T00:00:00", "end": "2026-02-05T00:00:00"}),
        ("list_incidents", {"city": "Bogotá"}),
        ("drop_database", {}),
    ],
)
def test_invalid_calls_raise_tool_error(name, arguments):
    with pytest.raises(ToolError):
        run_tool(name, arguments, load_availability())
