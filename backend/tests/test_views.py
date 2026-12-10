"""Tests for the HTTP layer: validation, status codes and the response shape."""

import json

import pytest
from django.test import Client

from routing import services

VALID = {
    "origin": "Dallas, TX",
    "destination": "Denver, CO",
    "departure": "2030-01-01T08:00:00-06:00",
    "load_lb": 42000,
    "interval_miles": 25,
}


def post(body, client=None):
    client = client or Client()
    data = body if isinstance(body, str) else json.dumps(body)
    return client.post("/api/plan", data=data, content_type="application/json")


def test_health():
    response = Client().get("/api/health")
    assert (response.status_code, response.json()) == (200, {"status": "ok"})


@pytest.mark.parametrize(
    "change",
    [
        {"origin": ""},
        {"origin": 5},
        {"destination": "   "},
        {"departure": "next tuesday"},
        {"departure": "2030-01-01T08:00:00"},  # no UTC offset
        {"load_lb": -1},
        {"load_lb": 80_001},
        {"load_lb": "heavy"},
        {"load_lb": True},
        {"interval_miles": 20},
    ],
)
def test_bad_input_is_400(change):
    response = post({**VALID, **change})
    assert response.status_code == 400
    assert response.json()["error"]


@pytest.mark.parametrize("missing", ["origin", "destination", "departure", "load_lb", "interval_miles"])
def test_missing_field_is_400(missing):
    body = {key: value for key, value in VALID.items() if key != missing}
    assert post(body).status_code == 400


def test_invalid_json_is_400():
    assert post("{not json").status_code == 400


def test_get_on_plan_is_405():
    assert Client().get("/api/plan").status_code == 405


def test_plan_success_matches_the_contract(apis, departure):
    body = {**VALID, "departure": departure.isoformat()}
    response = post(body)

    assert response.status_code == 200
    data = response.json()
    assert set(data) == {"origin", "destination", "departure", "load_lb", "interval_miles",
                         "recommended_route_id", "routes", "heatmap"}
    assert set(data["routes"][0]) == {"id", "label", "rank", "recommended", "distance_mi", "duration_h", "arrival",
                                      "geometry", "checkpoints", "miles_by_risk", "avg_risk", "summary"}
    assert set(data["heatmap"]) == {"start", "hours", "cell_deg", "points", "scores"}
    assert data["departure"] == departure.strftime("%Y-%m-%dT%H:%M:%SZ")


def test_place_not_found_is_400(apis, departure):
    apis.rsps.add(apis.rsps.GET, services.PHOTON_URL, json={"features": []})
    body = {**VALID, "origin": "Nowhereville", "departure": departure.isoformat()}
    response = post(body)
    assert response.status_code == 400
    assert "Nowhereville" in response.json()["error"]


def test_upstream_failure_is_502(apis, departure):
    apis.rsps.replace(apis.rsps.GET, services.OPEN_METEO_URL, status=503)
    response = post({**VALID, "departure": departure.isoformat()})
    assert response.status_code == 502
    assert "Open-Meteo" in response.json()["error"]


def test_rate_limited_weather_gives_a_short_502(apis, departure):
    apis.rsps.replace(apis.rsps.GET, services.OPEN_METEO_URL, status=429)
    response = post({**VALID, "departure": departure.isoformat()})
    assert response.status_code == 502
    assert "rate limit" in response.json()["error"]
    assert "http" not in response.json()["error"].lower().replace("http 429", "")
