"""Plans a trip: geocode, find 3 routes, sample weather along each, classify risk, rank, build heatmap."""

import math
from datetime import datetime, timedelta, timezone

from . import geo, risk, services

HEATMAP_HOURS = 49  # scores for hour 0 .. 48 after the departure hour
HEATMAP_SPACING_MI = 10  # sample the corridor every 10 miles along each route
HEATMAP_SIDE_MI = (15, 30)  # and this far to each side, so the corridor is about 60 miles wide
HEATMAP_CELL_DEG = 0.5  # samples snap to this grid (about 35 miles); one weather lookup per cell
HEATMAP_MAX_POINTS = 250  # Open-Meteo bills each location as one call (600 a minute on the free tier)
GEOMETRY_MIN_SPACING_MI = 0.5  # the drawn line does not need every OSRM vertex
MAX_FORECAST_DAYS = 15  # Open-Meteo forecasts reach about 16 days ahead
ROUTE_LABELS = "ABC"


def plan_trip(origin_text, destination_text, departure, load_lb, interval_miles):
    """Build the full response described in docs/api-contract.md. `departure` is timezone-aware."""
    departure = departure.astimezone(timezone.utc)
    origin = services.geocode(origin_text)
    destination = services.geocode(destination_text)
    routes = [_prepare_route(route, departure, interval_miles) for route in services.fetch_routes(origin, destination)]

    heat_start = departure.replace(minute=0, second=0, microsecond=0)
    window_end = max([heat_start + timedelta(hours=HEATMAP_HOURS)] + [r["arrival_dt"] for r in routes])
    if window_end > datetime.now(timezone.utc) + timedelta(days=MAX_FORECAST_DAYS):
        raise services.BadInput("Weather forecasts only cover the next two weeks; pick an earlier departure.")

    corridor = _corridor_points(routes)
    route_points = [(cp["lat"], cp["lon"]) for route in routes for cp in route["checkpoints"]]
    series = services.fetch_weather(route_points + corridor, heat_start, window_end)

    taken = 0
    for route in routes:
        count = len(route["checkpoints"])
        _assess_checkpoints(route["checkpoints"], series[taken : taken + count], load_lb)
        taken += count
    results = [_analyze_route(i, route, departure) for i, route in enumerate(routes)]
    _assign_ranks(results)
    best = next(route for route in results if route["recommended"])

    return {
        "origin": _place(origin),
        "destination": _place(destination),
        "departure": _iso(departure),
        "load_lb": load_lb,
        "interval_miles": interval_miles,
        "recommended_route_id": best["id"],
        "routes": results,
        "heatmap": _heatmap(corridor, series[taken:], heat_start),
    }


# --- building routes ------------------------------------------------------


def _checkpoint_miles(distance_mi, interval_miles):
    """Every `interval_miles` along the route, ending with the destination itself."""
    miles = [k * interval_miles for k in range(1, int(distance_mi // interval_miles) + 1)]
    miles = [mile for mile in miles if mile < distance_mi - 0.05]
    return miles + [distance_mi]


def _prepare_route(route, departure, interval_miles):
    """Add distance, checkpoints and ETAs to an OSRM route.

    Time is assumed proportional to distance: the truck is at mile m of D after duration * m / D.
    """
    geometry = route["geometry"]
    cumulative = geo.cumulative_miles(geometry)
    distance_mi = cumulative[-1]
    checkpoints = []
    for mile in _checkpoint_miles(distance_mi, interval_miles):
        lat, lon = geo.point_at_mile(geometry, cumulative, mile)
        eta = departure + timedelta(hours=route["duration_h"] * mile / distance_mi)
        checkpoints.append({"mile": mile, "lat": lat, "lon": lon, "eta_dt": eta})
    return {
        "geometry": geometry,
        "cumulative": cumulative,
        "distance_mi": distance_mi,
        "duration_h": route["duration_h"],
        "arrival_dt": departure + timedelta(hours=route["duration_h"]),
        "checkpoints": checkpoints,
    }


def _weather(series, when):
    """Weather at a time, rounded to the precision we show, so what is shown is what is classified."""
    wind, rain, snow = services.weather_at(series, when)
    return round(wind, 1), round(rain, 2), round(snow, 2)


def _assess_checkpoints(checkpoints, series_list, load_lb):
    """Fill each checkpoint with its weather and risk classification."""
    for checkpoint, series in zip(checkpoints, series_list):
        wind, rain, snow = _weather(series, checkpoint["eta_dt"])
        checkpoint.update(risk.classify_checkpoint(wind, rain, snow, load_lb))
        checkpoint.update(wind_mph=wind, rain_in_hr=rain, snow_in_hr=snow)


def _analyze_route(index, route, departure):
    """Compute miles per risk level, average risk and the output dict for one route."""
    previous_mile = 0.0
    segments = []
    for checkpoint in route["checkpoints"]:  # each checkpoint covers the miles up to itself
        segments.append((checkpoint["mile"] - previous_mile, checkpoint["risk"]))
        previous_mile = checkpoint["mile"]

    miles = risk.miles_by_risk(segments)
    average = risk.avg_risk(segments)
    stats = {"miles_by_risk": miles, "avg_risk": average, "duration_h": route["duration_h"]}
    geometry = geo.thin(route["geometry"], GEOMETRY_MIN_SPACING_MI)
    return {
        "id": f"r{index + 1}",
        "label": f"Route {ROUTE_LABELS[index]}",
        "rank": None,
        "recommended": False,
        "distance_mi": round(route["distance_mi"], 1),
        "duration_h": round(route["duration_h"], 2),
        "arrival": _iso(route["arrival_dt"]),
        "geometry": [[round(lat, 4), round(lon, 4)] for lat, lon in geometry],
        "checkpoints": [_checkpoint_output(cp) for cp in route["checkpoints"]],
        "miles_by_risk": {level: round(m, 1) for level, m in miles.items()},
        "avg_risk": round(average, 2),
        "summary": _summary(route["checkpoints"], miles),
        "_sort_key": risk.ranking_key(stats),
    }


def _checkpoint_output(checkpoint):
    return {
        "mile": round(checkpoint["mile"], 1),
        "lat": round(checkpoint["lat"], 4),
        "lon": round(checkpoint["lon"], 4),
        "eta": _iso(checkpoint["eta_dt"]),
        "wind_mph": checkpoint["wind_mph"],
        "rain_in_hr": checkpoint["rain_in_hr"],
        "snow_in_hr": checkpoint["snow_in_hr"],
        "levels": checkpoint["levels"],
        "load_rule": checkpoint["load_rule"],
        "risk": checkpoint["risk"],
        "score": checkpoint["score"],
    }


def _assign_ranks(results):
    """Rank routes best first and mark the best as recommended. Removes the private sort key."""
    for rank, route in enumerate(sorted(results, key=lambda r: r["_sort_key"]), start=1):
        route["rank"] = rank
        route["recommended"] = rank == 1
    for route in results:
        del route["_sort_key"]


def _summary(checkpoints, miles):
    """One line: the usual risk level, plus where the worst level starts and what causes it."""
    worst_score = max(cp["score"] for cp in checkpoints)
    if worst_score == 0:
        return "Low risk along the whole route."

    usual = max(risk.LEVELS, key=lambda level: miles[level])
    worst = risk.LEVELS[worst_score]
    text = f"Mostly {_name(usual)} risk"
    if worst != usual:
        first = next(cp for cp in checkpoints if cp["score"] == worst_score)
        text += f"; {miles[worst]:.1f} mi {_name(worst)} ({_cause(first)}) from mile {first['mile']:.0f}"
    return text + "."


def _name(level):
    return level.replace("_", " ")


def _cause(checkpoint):
    """Which conditions produced the checkpoint's risk level."""
    causes = [name for name, level in checkpoint["levels"].items() if level == checkpoint["risk"]]
    return " and ".join(causes) if causes else "heavy load"


# --- heatmap --------------------------------------------------------------


def _corridor_points(routes):
    """Grid cells along every route and to both sides of it, as cell centres, capped in number.

    Snapping to a fixed grid keeps the heatmap evenly spaced and lets later plans in the same area
    reuse cached weather.
    """
    cells = set()
    for route in routes:
        geometry, cumulative, distance = route["geometry"], route["cumulative"], route["distance_mi"]
        miles = [m for m in range(0, int(distance), HEATMAP_SPACING_MI)] + [distance]
        for mile in miles:
            behind = geo.point_at_mile(geometry, cumulative, mile - 5)
            ahead = geo.point_at_mile(geometry, cumulative, mile + 5)
            center = geo.point_at_mile(geometry, cumulative, mile)
            for side in (0, *HEATMAP_SIDE_MI, *(-s for s in HEATMAP_SIDE_MI)):
                point = geo.side_point(behind, ahead, center, side) if side else center
                cells.add((round(point[0] / HEATMAP_CELL_DEG), round(point[1] / HEATMAP_CELL_DEG)))
    points = [(row * HEATMAP_CELL_DEG, col * HEATMAP_CELL_DEG) for row, col in sorted(cells)]
    stride = math.ceil(len(points) / HEATMAP_MAX_POINTS)
    return points[::stride]


def _heatmap(points, series_list, start):
    """Weather-only risk index (0-4, one decimal) for each corridor point and each hour after `start`."""
    scores = [
        [round(risk.weather_index(*_weather(series, start + timedelta(hours=h))), 1) for h in range(HEATMAP_HOURS)]
        for series in series_list
    ]
    return {
        "start": _iso(start),
        "hours": HEATMAP_HOURS,
        "cell_deg": HEATMAP_CELL_DEG,
        "points": [[round(lat, 2), round(lon, 2)] for lat, lon in points],
        "scores": scores,
    }


# --- small formatters -----------------------------------------------------


def _iso(moment):
    return moment.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _place(place):
    return {"name": place["name"], "lat": round(place["lat"], 4), "lon": round(place["lon"], 4)}
