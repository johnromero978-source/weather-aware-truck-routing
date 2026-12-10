"""Tests for the geometry helpers."""

import pytest

from routing import geo

# Two points one degree of longitude apart on the equator: about 69.09 miles.
EQUATOR_DEGREE_MI = 69.09


def test_haversine_one_degree_of_longitude_on_the_equator():
    assert geo.haversine_miles((0, 0), (0, 1)) == pytest.approx(EQUATOR_DEGREE_MI, abs=0.1)


def test_haversine_known_city_pair():
    dallas, denver = (32.78, -96.80), (39.74, -104.99)
    assert geo.haversine_miles(dallas, denver) == pytest.approx(664, abs=8)


def test_cumulative_miles_starts_at_zero_and_grows():
    line = [(0, 0), (0, 1), (0, 2)]
    cumulative = geo.cumulative_miles(line)
    assert cumulative[0] == 0
    assert cumulative[1] == pytest.approx(EQUATOR_DEGREE_MI, abs=0.1)
    assert cumulative[2] == pytest.approx(2 * EQUATOR_DEGREE_MI, abs=0.2)


def test_point_at_mile_interpolates_inside_a_segment():
    line = [(0, 0), (0, 2)]
    cumulative = geo.cumulative_miles(line)
    lat, lon = geo.point_at_mile(line, cumulative, cumulative[-1] / 2)
    assert lat == pytest.approx(0, abs=1e-6)
    assert lon == pytest.approx(1, abs=1e-3)


def test_point_at_mile_clamps_to_the_ends():
    line = [(0, 0), (0, 1)]
    cumulative = geo.cumulative_miles(line)
    assert geo.point_at_mile(line, cumulative, -5) == (0, 0)
    assert geo.point_at_mile(line, cumulative, 9999) == (0, 1)


def test_thin_keeps_first_and_last_and_drops_close_points():
    line = [(0, i * 0.001) for i in range(1001)]  # about 69 miles in 1001 points
    thinned = geo.thin(line, min_miles=5)
    assert thinned[0] == line[0]
    assert thinned[-1] == line[-1]
    assert 10 < len(thinned) < 20


def test_offset_point_moves_the_requested_distance_and_bearing():
    # 90 degrees = east
    lat, lon = geo.offset_point((0, 0), bearing_deg=90, miles=EQUATOR_DEGREE_MI)
    assert lat == pytest.approx(0, abs=1e-6)
    assert lon == pytest.approx(1, abs=1e-3)


def test_bearing_north_and_east():
    assert geo.bearing((0, 0), (1, 0)) == pytest.approx(0, abs=1e-6)
    assert geo.bearing((0, 0), (0, 1)) == pytest.approx(90, abs=1e-6)


def test_side_point_is_perpendicular_to_the_line_at_the_requested_distance():
    start, end = (0, 0), (0, 2)  # an east-west line
    midpoint = (0, 1)
    left = geo.side_point(start, end, midpoint, miles=50)
    right = geo.side_point(start, end, midpoint, miles=-50)
    assert left[0] > 0 > right[0]  # north and south of the line
    assert left[1] == pytest.approx(1, abs=0.01)
    assert geo.haversine_miles(midpoint, left) == pytest.approx(50, abs=0.5)
