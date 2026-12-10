"""Tests for picking the hourly weather value nearest to an ETA."""

from datetime import datetime, timezone

from routing import services

HOUR = 3600
START = 1_800_000_000 - 1_800_000_000 % HOUR  # a whole hour
SERIES = {"start": START, "wind": [10.0, 20.0, 30.0], "rain": [0.0, 0.1, 0.2], "snow": [0.0, 0.0, 1.0]}


def at(seconds_after_start):
    return datetime.fromtimestamp(START + seconds_after_start, tz=timezone.utc)


def test_picks_the_nearest_hour():
    assert services.weather_at(SERIES, at(0))[0] == 10.0
    assert services.weather_at(SERIES, at(HOUR * 0.49))[0] == 10.0
    assert services.weather_at(SERIES, at(HOUR * 0.5))[0] == 20.0
    assert services.weather_at(SERIES, at(HOUR * 1.4))[0] == 20.0
    assert services.weather_at(SERIES, at(HOUR * 2))[0] == 30.0


def test_returns_wind_rain_and_snow_for_the_same_hour():
    assert services.weather_at(SERIES, at(HOUR * 2)) == (30.0, 0.2, 1.0)


def test_times_outside_the_series_use_the_closest_end():
    assert services.weather_at(SERIES, at(-5 * HOUR))[0] == 10.0
    assert services.weather_at(SERIES, at(50 * HOUR))[0] == 30.0
