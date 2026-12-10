"""Pure risk logic: threshold classification, load rules, mileage totals and ranking.

Nothing here touches the network or Django, so every rule can be unit tested directly.
"""

LEVELS = ("low", "moderate", "high", "severe", "no_travel")


def score(level):
    """Numeric score of a level: low = 0 ... no_travel = 4."""
    return LEVELS.index(level)


def _level_from_lower_bounds(value, moderate_from, high_from, severe_from):
    """Return the level for `value`; each bound is the first value that belongs to its level."""
    if value >= severe_from:
        return "severe"
    if value >= high_from:
        return "high"
    if value >= moderate_from:
        return "moderate"
    return "low"


def wind_level(mph):
    """Wind: moderate from 25, high from 35, severe from 45, no travel from 55 mph."""
    if mph >= 55:
        return "no_travel"
    return _level_from_lower_bounds(mph, 25, 35, 45)


def rain_level(in_hr):
    """Rain (in/hr): moderate from 0.10, high from 0.25, severe from 0.50, no travel above 1.00."""
    if in_hr > 1.00:
        return "no_travel"
    return _level_from_lower_bounds(in_hr, 0.10, 0.25, 0.50)


def snow_level(in_hr):
    """Snow (in/hr): moderate from 0.5, high from 1.0, severe from 2.0, no travel above 3.0."""
    if in_hr > 3.0:
        return "no_travel"
    return _level_from_lower_bounds(in_hr, 0.5, 1.0, 2.0)


def _worst(levels):
    return max(levels, key=score)


def load_rule(wind_mph, load_lb):
    """Return (rule_text, minimum_level) for the load rule that matches, or (None, "low")."""
    if wind_mph >= 55:
        return "Wind of 55 mph or more: no travel for any load", "no_travel"
    if wind_mph >= 45 and load_lb > 30_000:
        return "Wind of 45-54 mph with a load over 30,000 lb: no travel", "no_travel"
    if wind_mph >= 35 and load_lb > 40_000:
        return "Wind of 35-44 mph with a load over 40,000 lb: severe", "severe"
    return None, "low"


def classify_checkpoint(wind_mph, rain_in_hr, snow_in_hr, load_lb):
    """Classify one checkpoint: worst of the three conditions, then raised (never lowered) by load rules."""
    levels = {
        "wind": wind_level(wind_mph),
        "rain": rain_level(rain_in_hr),
        "snow": snow_level(snow_in_hr),
    }
    rule_text, rule_level = load_rule(wind_mph, load_lb)
    level = _worst([*levels.values(), rule_level])
    return {"levels": levels, "load_rule": rule_text, "risk": level, "score": score(level)}


def weather_score(wind_mph, rain_in_hr, snow_in_hr):
    """Weather-only score (no load rules), used by the heatmap."""
    return max(
        score(wind_level(wind_mph)),
        score(rain_level(rain_in_hr)),
        score(snow_level(snow_in_hr)),
    )


# Where each level starts, for low .. no_travel. Used to place a value inside its level.
_LEVEL_STARTS = {
    "wind": (0, 25, 35, 45, 55),
    "rain": (0, 0.10, 0.25, 0.50, 1.00),
    "snow": (0, 0.5, 1.0, 2.0, 3.0),
}


def _index(value, level, starts):
    """Level score plus how far `value` has moved through that level (0 .. 0.99)."""
    k = score(level)
    if k == len(LEVELS) - 1:
        return float(k)
    fraction = (value - starts[k]) / (starts[k + 1] - starts[k])
    return k + min(max(fraction, 0.0), 0.99)


def weather_index(wind_mph, rain_in_hr, snow_in_hr):
    """Continuous weather-only risk from 0 to 4 for the heatmap. Its whole part is `weather_score`.

    Wind of 30 mph gives 1.5: moderate, halfway to high. This lets the map show weather building
    up before it crosses a threshold, instead of jumping between five flat colours.
    """
    return max(
        _index(wind_mph, wind_level(wind_mph), _LEVEL_STARTS["wind"]),
        _index(rain_in_hr, rain_level(rain_in_hr), _LEVEL_STARTS["rain"]),
        _index(snow_in_hr, snow_level(snow_in_hr), _LEVEL_STARTS["snow"]),
    )


def miles_by_risk(segments):
    """Add up miles per level. `segments` is a list of (miles, level) pairs."""
    totals = {level: 0.0 for level in LEVELS}
    for miles, level in segments:
        totals[level] += miles
    return totals


def avg_risk(segments):
    """Mean score of the route, weighted by miles."""
    total_miles = sum(miles for miles, _ in segments)
    if total_miles == 0:
        return 0.0
    return sum(miles * score(level) for miles, level in segments) / total_miles


def ranking_key(stats):
    """Sort key (ascending = better): no travel, severe, high miles, then avg risk, then duration."""
    miles = stats["miles_by_risk"]
    return (miles["no_travel"], miles["severe"], miles["high"], stats["avg_risk"], stats["duration_h"])
