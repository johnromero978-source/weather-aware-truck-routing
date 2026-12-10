# API contract

The React app calls one endpoint on the Django backend. Both sides follow this document.

## `POST /api/plan`

### Request

```json
{
  "origin": "Dallas, TX",
  "destination": "Denver, CO",
  "departure": "2026-12-12T08:00:00-06:00",
  "load_lb": 42000,
  "interval_miles": 25
}
```

- `departure` is ISO 8601 with an offset. The browser sends its local time.
- `interval_miles` is 10, 25 or 50.
- `load_lb` is a number between 0 and 80000.

### Response 200

```json
{
  "origin": {"name": "Dallas, Texas, US", "lat": 32.78, "lon": -96.80},
  "destination": {"name": "Denver, Colorado, US", "lat": 39.74, "lon": -104.99},
  "departure": "2026-12-12T14:00:00Z",
  "load_lb": 42000,
  "interval_miles": 25,
  "recommended_route_id": "r1",
  "routes": [
    {
      "id": "r1",
      "label": "Route A",
      "rank": 1,
      "recommended": true,
      "distance_mi": 795.2,
      "duration_h": 12.4,
      "arrival": "2026-12-13T02:24:00Z",
      "geometry": [[32.78, -96.80], [32.80, -96.82]],
      "checkpoints": [
        {
          "mile": 25.0,
          "lat": 33.01,
          "lon": -97.10,
          "eta": "2026-12-12T14:24:00Z",
          "wind_mph": 18.2,
          "rain_in_hr": 0.02,
          "snow_in_hr": 0.0,
          "levels": {"wind": "low", "rain": "low", "snow": "low"},
          "load_rule": null,
          "risk": "low",
          "score": 0
        }
      ],
      "miles_by_risk": {"low": 700.0, "moderate": 70.0, "high": 25.2, "severe": 0.0, "no_travel": 0.0},
      "avg_risk": 0.15,
      "summary": "Mostly low risk; 25 mi high wind near Amarillo."
    }
  ],
  "heatmap": {
    "start": "2026-12-12T14:00:00Z",
    "hours": 49,
    "cell_deg": 0.5,
    "points": [[32.78, -96.80], [33.10, -97.20]],
    "scores": [[0.0, 0.4, 1.2], [0.3, 1.0, 1.6]]
  }
}
```

### Rules

- **Risk levels**, in order: `low` (score 0), `moderate` (1), `high` (2), `severe` (3), `no_travel` (4).
- **Checkpoint risk** is the worst of its wind, rain and snow levels. A load rule can then raise it, but never lower it.
- **Load rules**:
  - wind of 55 mph or more is `no_travel` for any load;
  - wind of 45–54 mph with a load over 30,000 lb is `no_travel`;
  - wind of 35–44 mph with a load over 40,000 lb is `severe`.
  - `load_rule` holds the text of the rule that applied, or null.
- **`miles_by_risk`**: each checkpoint covers the miles from the previous checkpoint (or the start) up to itself. The last stretch, from the last checkpoint to the destination, takes the level of a checkpoint placed at the destination. Totals add up to `distance_mi`.
- **`avg_risk`**: the mean score, weighted by those miles.
- **Ranking** sorts ascending by `no_travel` miles, then `severe` miles, then `high` miles, then `avg_risk`, then `duration_h`. The PDF does not mention No Travel; we treat it as worse than Severe.
- **`heatmap.scores[i][h]`**: the weather risk index at `points[i]`, `h` hours after `start`, with `h` from 0 to 48. It is a number from 0 to 4 with one decimal: the whole part is the risk level score, and the fraction is how far the weather has moved through that level (wind of 30 mph gives 1.5). It uses weather only, without the load rules, so the map is independent of the truck.
- **`heatmap.points`** are the centres of a regular grid of `cell_deg` degrees (0.5°, about 35 miles) covering every route and 30 miles to each side, at most 250 points. Cells outside the corridor are not sent.

### Errors

The response is `{"error": "message"}` with status 400 (bad input, place not found) or 502 (upstream API failed).
