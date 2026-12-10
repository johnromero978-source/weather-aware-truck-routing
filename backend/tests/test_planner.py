"""End-to-end tests of plan_trip with every outside service faked."""

import pytest

from routing import planner, risk, services


def plan(departure, load_lb=20_000, interval=25):
    return planner.plan_trip("Dallas, TX", "Denver, CO", departure, load_lb, interval)


def test_returns_three_labelled_routes_with_one_recommendation(apis, departure):
    result = plan(departure)

    assert [r["label"] for r in result["routes"]] == ["Route A", "Route B", "Route C"]
    assert [r["id"] for r in result["routes"]] == ["r1", "r2", "r3"]
    assert sorted(r["rank"] for r in result["routes"]) == [1, 2, 3]
    recommended = [r for r in result["routes"] if r["recommended"]]
    assert len(recommended) == 1
    assert recommended[0]["id"] == result["recommended_route_id"]
    assert result["origin"]["name"] == "Dallas, Texas, US"


def test_checkpoints_every_interval_and_end_at_the_destination(apis, departure):
    route = plan(departure, interval=50)["routes"][0]
    miles = [cp["mile"] for cp in route["checkpoints"]]

    assert miles[0] == 50
    assert miles[1] - miles[0] == pytest.approx(50, abs=0.1)
    assert miles[-1] == pytest.approx(route["distance_mi"], abs=0.1)
    assert all(a < b for a, b in zip(miles, miles[1:]))


def test_miles_by_risk_adds_up_to_the_distance(apis, departure):
    apis.weather = lambda lat, lon: (40.0, 0.0, 0.0) if lon < -100 else (10.0, 0.0, 0.0)
    for route in plan(departure)["routes"]:
        assert sum(route["miles_by_risk"].values()) == pytest.approx(route["distance_mi"], abs=0.3)
        assert route["miles_by_risk"]["high"] > 0


def test_etas_increase_and_arrival_matches_duration(apis, departure):
    route = plan(departure)["routes"][0]
    etas = [cp["eta"] for cp in route["checkpoints"]]

    assert etas == sorted(etas)
    assert route["checkpoints"][-1]["eta"] == route["arrival"]


def test_calm_weather_is_low_risk_everywhere(apis, departure):
    for route in plan(departure)["routes"]:
        assert route["miles_by_risk"]["low"] == pytest.approx(route["distance_mi"], abs=0.3)
        assert route["avg_risk"] == 0
        assert route["summary"] == "Low risk along the whole route."


def test_route_avoiding_the_storm_is_recommended(apis, departure):
    # Strong wind only in the north, where route B (the bent one) goes.
    apis.weather = lambda lat, lon: (40.0, 0.0, 0.0) if lat > 37.5 and -101 < lon < -98 else (10.0, 0.0, 0.0)
    result = plan(departure)
    by_id = {r["id"]: r for r in result["routes"]}

    assert by_id["r2"]["miles_by_risk"]["high"] > by_id["r1"]["miles_by_risk"]["high"] == 0
    assert result["recommended_route_id"] == "r1"
    assert "wind" in by_id["r2"]["summary"]


def test_ranking_follows_the_contract_order(apis, departure):
    apis.weather = lambda lat, lon: (40.0, 0.0, 0.0) if lat > 37.5 and -101 < lon < -98 else (10.0, 0.0, 0.0)
    routes = sorted(plan(departure)["routes"], key=lambda r: r["rank"])
    keys = [
        (r["miles_by_risk"]["no_travel"], r["miles_by_risk"]["severe"], r["miles_by_risk"]["high"], r["avg_risk"])
        for r in routes
    ]
    assert keys == sorted(keys)


def test_heavy_load_turns_high_wind_into_severe(apis, departure):
    apis.weather = lambda lat, lon: (40.0, 0.0, 0.0)

    heavy = plan(departure, load_lb=45_000)["routes"][0]["checkpoints"][0]
    light = plan(departure, load_lb=20_000)["routes"][0]["checkpoints"][0]

    assert (heavy["risk"], heavy["load_rule"] is not None) == ("severe", True)
    assert (light["risk"], light["load_rule"]) == ("high", None)


def test_checkpoint_fields_follow_the_contract(apis, departure):
    apis.weather = lambda lat, lon: (50.0, 0.3, 1.2)
    checkpoint = plan(departure, load_lb=10_000)["routes"][0]["checkpoints"][0]

    assert set(checkpoint) == {"mile", "lat", "lon", "eta", "wind_mph", "rain_in_hr", "snow_in_hr",
                               "levels", "load_rule", "risk", "score"}
    assert checkpoint["levels"] == {"wind": "severe", "rain": "high", "snow": "high"}
    assert checkpoint["risk"] == "severe"
    assert checkpoint["score"] == risk.score("severe")


def test_heatmap_shape_and_weather_only_index(apis, departure):
    apis.weather = lambda lat, lon: (40.0, 0.0, 0.0)
    heatmap = plan(departure, load_lb=80_000)["heatmap"]

    assert heatmap["hours"] == 49
    assert 0 < len(heatmap["points"]) <= 600
    assert len(heatmap["scores"]) == len(heatmap["points"])
    assert all(len(row) == 49 for row in heatmap["scores"])
    assert {score for row in heatmap["scores"] for score in row} == {2.5}  # high, halfway; load rules ignored
    assert heatmap["start"].endswith(":00:00Z")


def test_weather_is_requested_in_few_batched_calls_and_cached(apis, departure):
    plan(departure)
    first = apis.weather_requests
    plan(departure)

    assert 1 <= first <= 6
    assert apis.weather_requests == first  # second plan is served from the cache


def test_one_plan_stays_well_inside_the_open_meteo_minute_limit(apis, departure):
    plan(departure)

    # The free tier allows 600 locations a minute; one plan must leave room for a second one.
    assert apis.weather_locations <= 300


def test_heatmap_points_sit_on_a_regular_grid(apis, departure):
    points = plan(departure)["heatmap"]["points"]

    def on_grid(value):
        steps = value / planner.HEATMAP_CELL_DEG
        return abs(steps - round(steps)) < 1e-6

    assert all(on_grid(lat) and on_grid(lon) for lat, lon in points)
    assert len({tuple(point) for point in points}) == len(points)


def test_heatmap_reports_its_cell_size(apis, departure):
    assert plan(departure)["heatmap"]["cell_deg"] == planner.HEATMAP_CELL_DEG


def test_heatmap_corridor_has_no_holes_along_any_route(apis, departure):
    result = plan(departure, interval=10)
    cells = {tuple(point) for point in result["heatmap"]["points"]}
    size = planner.HEATMAP_CELL_DEG

    def cell_of(lat, lon):
        return (round(lat / size) * size, round(lon / size) * size)

    for route in result["routes"]:
        for checkpoint in route["checkpoints"]:
            assert cell_of(checkpoint["lat"], checkpoint["lon"]) in cells


def test_routes_are_cached_between_plans(apis, departure):
    plan(departure)
    first = apis.osrm_requests
    plan(departure, load_lb=60_000)  # same places, different truck: the roads are the same

    assert first >= 1
    assert apis.osrm_requests == first


def test_pads_to_three_routes_with_via_points(apis, departure):
    apis.alternatives = 1
    routes = plan(departure)["routes"]
    assert len(routes) == 3
    assert len({r["distance_mi"] for r in routes}) == 3


def test_via_routes_much_slower_than_the_fastest_are_dropped(apis, departure):
    apis.via_speed_mph = 20  # a via point that drags the route onto slow roads
    routes = plan(departure)["routes"]
    fastest = min(r["duration_h"] for r in routes)
    assert len(routes) == 2  # only the two OSRM routes are left
    assert all(r["duration_h"] <= services.MAX_DETOUR_RATIO * fastest for r in routes)


def test_near_identical_routes_count_as_duplicates():
    route = {"osrm_distance_mi": 500.0, "duration_h": 8.0}
    assert services._is_duplicate({"osrm_distance_mi": 505.0, "duration_h": 8.1}, [route])
    assert not services._is_duplicate({"osrm_distance_mi": 540.0, "duration_h": 8.1}, [route])
    assert not services._is_duplicate({"osrm_distance_mi": 505.0, "duration_h": 9.5}, [route])


def test_unknown_place_is_bad_input(apis, departure):
    apis.rsps.add(apis.rsps.GET, services.PHOTON_URL, json={"features": []})
    with pytest.raises(services.BadInput):
        planner.plan_trip("Nowhereville", "Denver", departure, 1000, 25)


def test_geocoding_falls_back_to_photon(apis, departure):
    apis.rsps.replace(apis.rsps.GET, services.NOMINATIM_URL, status=500)
    apis.rsps.add(
        apis.rsps.GET,
        services.PHOTON_URL,
        json={"features": [{"geometry": {"coordinates": [-96.8, 32.78]}, "properties": {"name": "Dallas", "state": "Texas", "countrycode": "US"}}]},
    )
    place = services.geocode("Dallas")
    assert place == {"name": "Dallas, Texas, US", "lat": 32.78, "lon": -96.8}


def test_upstream_failure_is_reported(apis, departure):
    apis.rsps.replace(apis.rsps.GET, services.OPEN_METEO_URL, status=500)
    with pytest.raises(services.UpstreamError):
        plan(departure)


def test_departure_beyond_the_forecast_is_bad_input(apis, departure):
    from datetime import timedelta

    with pytest.raises(services.BadInput):
        plan(departure + timedelta(days=30))
