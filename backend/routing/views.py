"""HTTP views: POST /api/plan and GET /api/health. Plain Django, no REST framework."""

import json
from datetime import datetime

from django.http import JsonResponse
from django.views.decorators.http import require_GET, require_POST

from . import planner, services

VALID_INTERVALS = (10, 25, 50)
MAX_LOAD_LB = 80_000


def _error(message, status):
    return JsonResponse({"error": message}, status=status)


def _parse_request(raw_body):
    """Validate the JSON body and return (origin, destination, departure, load_lb, interval_miles)."""
    try:
        body = json.loads(raw_body)
    except ValueError:
        raise services.BadInput("Request body must be valid JSON.")
    if not isinstance(body, dict):
        raise services.BadInput("Request body must be a JSON object.")

    places = []
    for field in ("origin", "destination"):
        value = body.get(field)
        if not isinstance(value, str) or not value.strip():
            raise services.BadInput(f"{field} is required.")
        places.append(value.strip())

    try:
        departure = datetime.fromisoformat(body["departure"])
    except (KeyError, TypeError, ValueError):
        raise services.BadInput("departure must be an ISO 8601 date and time.")
    if departure.tzinfo is None:
        raise services.BadInput("departure must include a UTC offset, e.g. 2026-12-12T08:00:00-06:00.")

    load_lb = body.get("load_lb")
    if isinstance(load_lb, bool) or not isinstance(load_lb, (int, float)) or not 0 <= load_lb <= MAX_LOAD_LB:
        raise services.BadInput(f"load_lb must be a number between 0 and {MAX_LOAD_LB}.")

    interval_miles = body.get("interval_miles")
    if interval_miles not in VALID_INTERVALS or isinstance(interval_miles, bool):
        raise services.BadInput("interval_miles must be 10, 25 or 50.")

    return places[0], places[1], departure, load_lb, interval_miles


@require_POST
def plan(request):
    """Plan a trip: returns 3 routes with weather risk, a recommendation and heatmap data."""
    try:
        arguments = _parse_request(request.body)
        return JsonResponse(planner.plan_trip(*arguments))
    except services.BadInput as error:
        return _error(str(error), 400)
    except services.UpstreamError as error:
        return _error(str(error), 502)


@require_GET
def health(request):
    return JsonResponse({"status": "ok"})
