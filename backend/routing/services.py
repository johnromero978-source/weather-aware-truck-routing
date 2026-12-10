"""Thin clients for the three outside services: geocoding, routing and weather.

Every call has a timeout and turns network problems into `UpstreamError`, so views can answer 502.
Bad user input (unknown place, no route) raises `BadInput`, which views answer with 400.
"""

import math
from urllib.parse import quote

import requests
from django.core.cache import cache

from . import geo

TIMEOUT_S = 15
USER_AGENT = "spotter-truck-routing-demo"

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
PHOTON_URL = "https://photon.komoot.io/api/"
OSRM_URL = "https://router.project-osrm.org/route/v1/driving/"
OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"

WEATHER_CACHE_SECONDS = 30 * 60
ROUTE_CACHE_SECONDS = 6 * 60 * 60
GEOCODE_CACHE_SECONDS = 24 * 60 * 60
WEATHER_BATCH_SIZE = 100  # coordinates per Open-Meteo request
METERS_PER_MILE = 1609.344

# Extra routes are found through a via point this fraction of the straight-line distance
# off the origin-destination line (left first, then right, getting wider).
VIA_OFFSETS = (0.10, -0.10, 0.20, -0.20, 0.30, -0.30)
MAX_ROUTES = 3
DUPLICATE_TOLERANCE = 0.02  # routes within 2% distance and duration are "the same route"
MAX_DETOUR_RATIO = 1.5  # ignore via routes over 50% longer or slower than the fastest route


class BadInput(Exception):
    """The request cannot be satisfied (unknown place, no drivable route). Maps to HTTP 400."""


class UpstreamError(Exception):
    """An outside service failed or returned something unusable. Maps to HTTP 502."""


def _get_json(url, params, service):
    """GET a URL and return its JSON, converting any failure to UpstreamError."""
    try:
        response = requests.get(url, params=params, headers={"User-Agent": USER_AGENT}, timeout=TIMEOUT_S)
        response.raise_for_status()
        return response.json()
    except requests.HTTPError as error:  # keep the message short: the URL can be very long
        status = error.response.status_code
        hint = " (rate limit reached, try again in a minute)" if status == 429 else ""
        raise UpstreamError(f"{service} returned HTTP {status}{hint}") from error
    except (requests.RequestException, ValueError) as error:
        raise UpstreamError(f"{service} request failed: {type(error).__name__}") from error


# --- geocoding ------------------------------------------------------------


def _place_name(*parts):
    return ", ".join(part for part in parts if part)


def _geocode_nominatim(query):
    params = {"q": query, "format": "json", "limit": 1, "addressdetails": 1}
    results = _get_json(NOMINATIM_URL, params, "Nominatim")
    if not results:
        return None
    hit = results[0]
    address = hit.get("address", {})
    name = _place_name(hit.get("name"), address.get("state"), address.get("country_code", "").upper())
    return {"name": name or hit["display_name"], "lat": float(hit["lat"]), "lon": float(hit["lon"])}


def _geocode_photon(query):
    results = _get_json(PHOTON_URL, {"q": query, "limit": 1}, "Photon")
    features = results.get("features", [])
    if not features:
        return None
    properties = features[0]["properties"]
    lon, lat = features[0]["geometry"]["coordinates"]
    name = _place_name(properties.get("name"), properties.get("state"), properties.get("countrycode"))
    return {"name": name or query, "lat": lat, "lon": lon}


def geocode(query):
    """Turn a place name into {"name", "lat", "lon"}. Tries Nominatim, then Photon."""
    key = "geocode:" + quote(query.strip().lower())  # quote: cache keys must not contain spaces
    cached = cache.get(key)
    if cached:
        return cached

    failures = []
    for lookup in (_geocode_nominatim, _geocode_photon):
        try:
            place = lookup(query)
        except UpstreamError as error:
            failures.append(error)
            continue
        if place:
            cache.set(key, place, GEOCODE_CACHE_SECONDS)
            return place
    if failures:
        raise UpstreamError("Geocoding is unavailable right now: " + "; ".join(map(str, failures)))
    raise BadInput(f'Place not found: "{query}"')


# --- routing --------------------------------------------------------------


def _osrm_routes(places, alternatives):
    """Ask OSRM for driving routes through `places` (list of {"lat","lon"}). Returns route dicts."""
    coordinates = ";".join(f"{place['lon']},{place['lat']}" for place in places)
    params = {"alternatives": "3" if alternatives else "false", "overview": "full", "geometries": "geojson"}
    data = _get_json(OSRM_URL + coordinates, params, "OSRM")
    if data.get("code") == "NoRoute":
        raise BadInput("No drivable route between those places.")
    if data.get("code") != "Ok":
        raise UpstreamError(f"OSRM returned {data.get('code')}: {data.get('message', '')}")
    return [
        {
            "geometry": [(lat, lon) for lon, lat in route["geometry"]["coordinates"]],
            "duration_h": route["duration"] / 3600,
            "osrm_distance_mi": route["distance"] / METERS_PER_MILE,
        }
        for route in data["routes"]
    ]


def _close(a, b):
    return abs(a - b) <= DUPLICATE_TOLERANCE * max(a, b)


def _is_duplicate(route, others):
    return any(
        _close(route["osrm_distance_mi"], other["osrm_distance_mi"]) and _close(route["duration_h"], other["duration_h"])
        for other in others
    )


def fetch_routes(origin, destination):
    """Return up to 3 distinct driving routes, cached for some hours (roads change slowly; weather does not)."""
    key = f"routes:{origin['lat']:.4f},{origin['lon']:.4f}:{destination['lat']:.4f},{destination['lon']:.4f}"
    routes = cache.get(key)
    if routes is None:
        routes = _find_routes(origin, destination)
        cache.set(key, routes, ROUTE_CACHE_SECONDS)
    return routes


def _find_routes(origin, destination):
    """Up to 3 distinct driving routes, fastest first.

    OSRM's own alternatives come first. If it returns fewer than 3, extra candidates are routed
    through a via point beside the midpoint of the straight line, and near-identical ones dropped.
    """
    routes = []
    for route in _osrm_routes([origin, destination], alternatives=True):
        if len(routes) < MAX_ROUTES and not _is_duplicate(route, routes):
            routes.append(route)

    start, end = (origin["lat"], origin["lon"]), (destination["lat"], destination["lon"])
    midpoint = ((start[0] + end[0]) / 2, (start[1] + end[1]) / 2)
    straight_mi = geo.haversine_miles(start, end)
    for offset in VIA_OFFSETS:
        if len(routes) >= MAX_ROUTES:
            break
        lat, lon = geo.side_point(start, end, midpoint, offset * straight_mi)
        try:
            candidate = _osrm_routes([origin, {"lat": lat, "lon": lon}, destination], alternatives=False)[0]
        except (UpstreamError, BadInput):
            continue  # a failed extra candidate is not worth failing the whole plan
        fastest = min(routes, key=lambda route: route["duration_h"])
        too_long = (
            candidate["osrm_distance_mi"] > MAX_DETOUR_RATIO * fastest["osrm_distance_mi"]
            or candidate["duration_h"] > MAX_DETOUR_RATIO * fastest["duration_h"]
        )
        if not too_long and not _is_duplicate(candidate, routes):
            routes.append(candidate)
    return routes


# --- weather --------------------------------------------------------------


def _grid(point):
    """Round a point to 0.1 degrees (about 7 miles), the resolution of the weather model."""
    return (round(point[0], 1), round(point[1], 1))


def _weather_cache_key(cell, start_date, end_date):
    return f"weather:{cell[0]}:{cell[1]}:{start_date}:{end_date}"


def _fetch_weather_batch(cells, start_date, end_date):
    """One Open-Meteo request for many cells. Returns a list of hourly series, one per cell."""
    params = {
        "latitude": ",".join(str(lat) for lat, _ in cells),
        "longitude": ",".join(str(lon) for _, lon in cells),
        "hourly": "wind_speed_10m,rain,snowfall",
        "wind_speed_unit": "mph",
        "precipitation_unit": "inch",
        "timezone": "GMT",
        "timeformat": "unixtime",
        "start_date": start_date,
        "end_date": end_date,
    }
    data = _get_json(OPEN_METEO_URL, params, "Open-Meteo")
    if isinstance(data, dict):  # a single location comes back as an object, not a list
        data = [data]
    if len(data) != len(cells):
        raise UpstreamError("Open-Meteo returned an unexpected number of locations.")
    try:
        return [
            {
                "start": item["hourly"]["time"][0],
                "wind": [v or 0.0 for v in item["hourly"]["wind_speed_10m"]],
                "rain": [v or 0.0 for v in item["hourly"]["rain"]],
                "snow": [v or 0.0 for v in item["hourly"]["snowfall"]],
            }
            for item in data
        ]
    except (KeyError, IndexError, TypeError) as error:
        raise UpstreamError(f"Open-Meteo response was not understood: {error}") from error


def fetch_weather(points, start, end):
    """Hourly wind, rain and snow for each point between datetimes `start` and `end` (UTC).

    Points are rounded to a 0.1 degree grid; duplicates share one lookup and each cell is cached
    for 30 minutes. Returns a list of series aligned with `points`.
    """
    start_date, end_date = start.date().isoformat(), end.date().isoformat()
    cells = sorted({_grid(point) for point in points})
    keys = {cell: _weather_cache_key(cell, start_date, end_date) for cell in cells}

    series = cache.get_many(keys.values())
    missing = [cell for cell in cells if keys[cell] not in series]
    for i in range(0, len(missing), WEATHER_BATCH_SIZE):
        batch = missing[i : i + WEATHER_BATCH_SIZE]
        fetched = _fetch_weather_batch(batch, start_date, end_date)
        for cell, cell_series in zip(batch, fetched):
            series[keys[cell]] = cell_series
        cache.set_many({keys[cell]: s for cell, s in zip(batch, fetched)}, WEATHER_CACHE_SECONDS)

    return [series[keys[_grid(point)]] for point in points]


def weather_at(series, when):
    """(wind_mph, rain_in_hr, snow_in_hr) from the hourly value nearest to datetime `when`."""
    hours_since_start = (when.timestamp() - series["start"]) / 3600
    index = min(max(math.floor(hours_since_start + 0.5), 0), len(series["wind"]) - 1)
    return series["wind"][index], series["rain"][index], series["snow"][index]
