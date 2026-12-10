"""Shared fixtures: a fake Nominatim, OSRM and Open-Meteo so no test touches the network."""

import json
import re
from datetime import datetime, timedelta, timezone
from urllib.parse import parse_qs, urlsplit

import pytest
import responses
from django.core.cache import cache

from routing import geo, services

DALLAS = {"name": "Dallas", "lat": "32.78", "lon": "-96.80", "display_name": "Dallas, Texas, US",
          "address": {"state": "Texas", "country_code": "us"}}
DENVER = {"name": "Denver", "lat": "39.74", "lon": "-104.99", "display_name": "Denver, Colorado, US",
          "address": {"state": "Colorado", "country_code": "us"}}
CITIES = {"dallas": DALLAS, "denver": DENVER}


@pytest.fixture(autouse=True)
def clear_cache():
    cache.clear()


@pytest.fixture
def departure():
    """A departure far enough in the future to be inside the forecast window."""
    return (datetime.now(timezone.utc) + timedelta(days=1)).replace(microsecond=0)


def _line(points):
    """OSRM geometry (lon, lat pairs) with a vertex about every 10 miles along a polyline."""
    coordinates = []
    for a, b in zip(points, points[1:]):
        steps = max(1, int(geo.haversine_miles(a, b) // 10))
        for i in range(steps):
            f = i / steps
            coordinates.append([a[1] + (b[1] - a[1]) * f, a[0] + (b[0] - a[0]) * f])
    coordinates.append([points[-1][1], points[-1][0]])
    return coordinates


def _osrm_route(points, speed_mph=60):
    coordinates = _line(points)
    miles = geo.cumulative_miles([(lat, lon) for lon, lat in coordinates])[-1]
    return {"geometry": {"coordinates": coordinates}, "distance": miles * services.METERS_PER_MILE,
            "duration": miles / speed_mph * 3600}


class FakeApis:
    """Registers fake services with `responses`. `weather` is a function (lat, lon) -> (wind, rain, snow)."""

    def __init__(self, rsps):
        self.weather = lambda lat, lon: (10.0, 0.0, 0.0)  # calm everywhere
        self.alternatives = 2  # how many routes OSRM returns on its own
        self.via_speed_mph = 50  # average speed of routes forced through a via point
        self.weather_requests = 0
        self.osrm_requests = 0
        self.weather_locations = 0  # Open-Meteo bills each location as one call
        rsps.add_callback(responses.GET, services.NOMINATIM_URL, callback=self._nominatim)
        rsps.add_callback(responses.GET, re.compile(r"https://router\.project-osrm\.org/.*"), callback=self._osrm)
        rsps.add_callback(responses.GET, services.OPEN_METEO_URL, callback=self._open_meteo)

    def _nominatim(self, request):
        query = parse_qs(urlsplit(request.url).query)["q"][0].lower()
        hits = [city for name, city in CITIES.items() if name in query]
        return 200, {}, json.dumps(hits)

    def _osrm(self, request):
        self.osrm_requests += 1
        parsed = urlsplit(request.url)
        stops = [tuple(float(x) for x in pair.split(",")[::-1]) for pair in parsed.path.split("/")[-1].split(";")]
        if len(stops) == 2:  # origin -> destination: a straight route plus a slower one bending north
            origin, destination = stops
            bend = ((origin[0] + destination[0]) / 2 + 3, (origin[1] + destination[1]) / 2)
            routes = [_osrm_route([origin, destination]), _osrm_route([origin, bend, destination], speed_mph=55)]
            routes = routes[: self.alternatives]
        else:  # origin -> via -> destination
            routes = [_osrm_route(stops, speed_mph=self.via_speed_mph)]
        return 200, {}, json.dumps({"code": "Ok", "routes": routes})

    def _open_meteo(self, request):
        self.weather_requests += 1
        query = parse_qs(urlsplit(request.url).query)
        lats = [float(x) for x in query["latitude"][0].split(",")]
        lons = [float(x) for x in query["longitude"][0].split(",")]
        self.weather_locations += len(lats)
        first = datetime.fromisoformat(query["start_date"][0]).replace(tzinfo=timezone.utc)
        last = datetime.fromisoformat(query["end_date"][0]).replace(tzinfo=timezone.utc) + timedelta(hours=23)
        times = [int((first + timedelta(hours=h)).timestamp()) for h in range(int((last - first).total_seconds() // 3600) + 1)]
        locations = []
        for lat, lon in zip(lats, lons):
            wind, rain, snow = self.weather(lat, lon)
            locations.append({"hourly": {"time": times, "wind_speed_10m": [wind] * len(times),
                                         "rain": [rain] * len(times), "snowfall": [snow] * len(times)}})
        return 200, {}, json.dumps(locations if len(locations) > 1 else locations[0])


@pytest.fixture
def apis():
    with responses.RequestsMock(assert_all_requests_are_fired=False) as rsps:
        fake = FakeApis(rsps)
        fake.rsps = rsps
        yield fake
