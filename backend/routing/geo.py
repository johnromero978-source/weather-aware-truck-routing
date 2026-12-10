"""Geometry helpers. A point is a (lat, lon) tuple in degrees; distances are in miles."""

import math
from bisect import bisect_right

EARTH_RADIUS_MI = 3958.8


def haversine_miles(a, b):
    """Great-circle distance between two points."""
    lat1, lon1, lat2, lon2 = map(math.radians, (*a, *b))
    h = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 2 * EARTH_RADIUS_MI * math.asin(math.sqrt(h))


def cumulative_miles(points):
    """Distance from the first point to each point along the line (first value is 0)."""
    cumulative = [0.0]
    for previous, current in zip(points, points[1:]):
        cumulative.append(cumulative[-1] + haversine_miles(previous, current))
    return cumulative


def point_at_mile(points, cumulative, mile):
    """The point `mile` miles along the line, interpolated inside its segment. Clamped to the ends."""
    if mile <= 0:
        return points[0]
    if mile >= cumulative[-1]:
        return points[-1]
    i = bisect_right(cumulative, mile)  # points[i-1] .. points[i] contains the mile
    segment = cumulative[i] - cumulative[i - 1]
    fraction = (mile - cumulative[i - 1]) / segment if segment else 0.0
    (lat1, lon1), (lat2, lon2) = points[i - 1], points[i]
    return (lat1 + (lat2 - lat1) * fraction, lon1 + (lon2 - lon1) * fraction)


def thin(points, min_miles):
    """Drop points closer than `min_miles` to the last kept one. Keeps the first and last point."""
    kept = [points[0]]
    for point in points[1:-1]:
        if haversine_miles(kept[-1], point) >= min_miles:
            kept.append(point)
    kept.append(points[-1])
    return kept


def bearing(a, b):
    """Initial compass bearing from a to b in degrees (0 = north, 90 = east)."""
    lat1, lon1, lat2, lon2 = map(math.radians, (*a, *b))
    y = math.sin(lon2 - lon1) * math.cos(lat2)
    x = math.cos(lat1) * math.sin(lat2) - math.sin(lat1) * math.cos(lat2) * math.cos(lon2 - lon1)
    return math.degrees(math.atan2(y, x)) % 360


def offset_point(point, bearing_deg, miles):
    """The point reached by travelling `miles` from `point` along `bearing_deg`."""
    lat1, lon1 = map(math.radians, point)
    theta = math.radians(bearing_deg)
    delta = miles / EARTH_RADIUS_MI
    lat2 = math.asin(math.sin(lat1) * math.cos(delta) + math.cos(lat1) * math.sin(delta) * math.cos(theta))
    lon2 = lon1 + math.atan2(
        math.sin(theta) * math.sin(delta) * math.cos(lat1),
        math.cos(delta) - math.sin(lat1) * math.sin(lat2),
    )
    return (math.degrees(lat2), (math.degrees(lon2) + 540) % 360 - 180)


def side_point(start, end, around, miles):
    """A point `miles` to the left (negative = right) of the line start->end, measured from `around`."""
    return offset_point(around, bearing(start, end) - 90, miles)
