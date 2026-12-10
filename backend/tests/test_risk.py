"""Tests for the pure risk logic: thresholds, load rules, mileage totals and ranking."""

import pytest

from routing import risk


@pytest.mark.parametrize(
    "mph, expected",
    [
        (0, "low"),
        (24.9, "low"),
        (25, "moderate"),
        (34.9, "moderate"),
        (35, "high"),
        (44.9, "high"),
        (45, "severe"),
        (54.9, "severe"),
        (55, "no_travel"),
        (80, "no_travel"),
    ],
)
def test_wind_level_boundaries(mph, expected):
    assert risk.wind_level(mph) == expected


@pytest.mark.parametrize(
    "in_hr, expected",
    [
        (0, "low"),
        (0.09, "low"),
        (0.10, "moderate"),
        (0.24, "moderate"),
        (0.25, "high"),
        (0.49, "high"),
        (0.50, "severe"),
        (1.00, "severe"),
        (1.01, "no_travel"),
    ],
)
def test_rain_level_boundaries(in_hr, expected):
    assert risk.rain_level(in_hr) == expected


@pytest.mark.parametrize(
    "in_hr, expected",
    [
        (0, "low"),
        (0.49, "low"),
        (0.5, "moderate"),
        (0.99, "moderate"),
        (1.0, "high"),
        (1.99, "high"),
        (2.0, "severe"),
        (3.0, "severe"),
        (3.01, "no_travel"),
    ],
)
def test_snow_level_boundaries(in_hr, expected):
    assert risk.snow_level(in_hr) == expected


def test_score_follows_level_order():
    assert [risk.score(level) for level in risk.LEVELS] == [0, 1, 2, 3, 4]


# --- load rules -----------------------------------------------------------


@pytest.mark.parametrize("load_lb", [0, 20_000, 80_000])
def test_wind_55_is_no_travel_for_any_load(load_lb):
    result = risk.classify_checkpoint(wind_mph=55, rain_in_hr=0, snow_in_hr=0, load_lb=load_lb)
    assert result["risk"] == "no_travel"


def test_wind_45_to_54_with_heavy_load_is_no_travel():
    result = risk.classify_checkpoint(50, 0, 0, load_lb=30_001)
    assert result["risk"] == "no_travel"
    assert result["load_rule"] is not None


def test_wind_45_to_54_with_load_of_exactly_30000_stays_severe():
    result = risk.classify_checkpoint(50, 0, 0, load_lb=30_000)
    assert result["risk"] == "severe"
    assert result["load_rule"] is None


def test_wind_35_to_44_with_load_over_40000_is_severe():
    result = risk.classify_checkpoint(40, 0, 0, load_lb=40_001)
    assert result["levels"]["wind"] == "high"
    assert result["risk"] == "severe"
    assert result["load_rule"] is not None


def test_wind_35_to_44_with_load_of_exactly_40000_stays_high():
    result = risk.classify_checkpoint(40, 0, 0, load_lb=40_000)
    assert result["risk"] == "high"
    assert result["load_rule"] is None


def test_load_rules_do_not_apply_below_their_wind_range():
    result = risk.classify_checkpoint(30, 0, 0, load_lb=80_000)
    assert result["risk"] == "moderate"
    assert result["load_rule"] is None


def test_load_rules_never_lower_risk():
    # Snow is already no_travel; the wind rule (severe) must not pull it down.
    result = risk.classify_checkpoint(wind_mph=40, rain_in_hr=0, snow_in_hr=3.5, load_lb=50_000)
    assert result["levels"]["snow"] == "no_travel"
    assert result["risk"] == "no_travel"


def test_checkpoint_risk_is_the_worst_of_the_three_conditions():
    result = risk.classify_checkpoint(wind_mph=26, rain_in_hr=0.6, snow_in_hr=0.5, load_lb=10_000)
    assert result["levels"] == {"wind": "moderate", "rain": "severe", "snow": "moderate"}
    assert result["risk"] == "severe"
    assert result["score"] == 3


def test_weather_score_ignores_the_load():
    assert risk.weather_score(wind_mph=40, rain_in_hr=0, snow_in_hr=0) == 2
    assert risk.weather_score(wind_mph=0, rain_in_hr=0, snow_in_hr=0) == 0


# --- mileage and ranking --------------------------------------------------


def test_miles_by_risk_sums_to_total_distance():
    segments = [(25.0, "low"), (25.0, "high"), (12.5, "low"), (7.5, "severe")]
    miles = risk.miles_by_risk(segments)
    assert miles == {"low": 37.5, "moderate": 0.0, "high": 25.0, "severe": 7.5, "no_travel": 0.0}
    assert sum(miles.values()) == pytest.approx(70.0)


def test_avg_risk_is_weighted_by_miles():
    # 75 miles at score 0 and 25 miles at score 2 -> 0.5
    assert risk.avg_risk([(75.0, "low"), (25.0, "high")]) == pytest.approx(0.5)


def test_avg_risk_of_empty_route_is_zero():
    assert risk.avg_risk([]) == 0.0


def _stats(no_travel=0, severe=0, high=0, avg=0.0, duration=10.0):
    return {
        "miles_by_risk": {"low": 0, "moderate": 0, "high": high, "severe": severe, "no_travel": no_travel},
        "avg_risk": avg,
        "duration_h": duration,
    }


def test_ranking_order_is_no_travel_then_severe_then_high_then_avg_then_duration():
    routes = {
        "no_travel_miles": _stats(no_travel=1),
        "severe_miles": _stats(severe=5),
        "high_miles": _stats(high=50),
        "avg_risk": _stats(avg=0.4),
        "duration": _stats(avg=0.3, duration=12),
        "best": _stats(avg=0.3, duration=9),
    }
    ordered = sorted(routes, key=lambda name: risk.ranking_key(routes[name]))
    assert ordered == ["best", "duration", "avg_risk", "high_miles", "severe_miles", "no_travel_miles"]


@pytest.mark.parametrize(
    "wind, rain, snow, expected",
    [
        (0, 0, 0, 0.0),
        (12.5, 0, 0, 0.5),  # halfway to moderate wind
        (25, 0, 0, 1.0),
        (30, 0, 0, 1.5),
        (40, 0, 0, 2.5),
        (55, 0, 0, 4.0),
        (90, 0, 0, 4.0),  # capped at no travel
        (0, 0.175, 0, 1.5),  # rain halfway through moderate
        (0, 0.75, 0, 3.5),
        (0, 0, 1.5, 2.5),  # snow halfway through high
        (30, 0.75, 0.2, 3.5),  # the worst hazard wins
    ],
)
def test_weather_index_interpolates_inside_each_level(wind, rain, snow, expected):
    assert risk.weather_index(wind, rain, snow) == pytest.approx(expected)


@pytest.mark.parametrize("wind", [0, 10, 24.9, 25, 34.9, 35, 44.9, 45, 54.9, 55, 70])
def test_weather_index_whole_part_is_the_wind_level(wind):
    assert int(risk.weather_index(wind, 0, 0)) == risk.weather_score(wind, 0, 0)
