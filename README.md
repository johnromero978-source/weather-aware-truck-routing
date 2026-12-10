# Weather-Aware Truck Routing

A React + Django app that helps a truck driver pick the safest of three routes. It weighs the forecast weather at the
time the truck reaches each point, the load weight and the travel time.

**Live app:** <https://spotter-truck-routing-s31x.onrender.com> · **API contract:** [`docs/api-contract.md`](docs/api-contract.md)

![Denver to Salt Lake City: Route B is recommended over the shorter Route A, which has 75 miles of moderate wind](docs/screenshots/01-routes-and-recommendation.png)

More screenshots: [heatmap at +2 h](docs/screenshots/02-heatmap-hour-a-h2.png),
[heatmap at +26 h](docs/screenshots/03-heatmap-hour-b-h26.png),
[checkpoint detail](docs/screenshots/04-checkpoint-risk-detail.png),
[route detail panel](docs/screenshots/05-route-detail-panel.png),
[mobile](docs/screenshots/06-mobile-route-panel.png).

## What it does

1. The driver enters an origin, a destination, a departure time, a load weight and a checkpoint interval (10, 25 or 50 miles).
2. The backend finds 3 driving routes and places a checkpoint every N miles, each with the truck's ETA.
3. It gets the hourly forecast for every checkpoint **at its ETA**, classifies the risk and applies the load rules.
4. It ranks the routes and recommends the best one.
5. The map shows every route, its checkpoints (risk, ETA, weather), a summary card per route and a weather heatmap
   along the corridor with a 0–48 h slider. The recommended route is drawn coloured by risk, stretch by stretch;
   alternatives are dashed and turn solid when selected. The interface borrows the language of US highway signs
   (guide-sign panels, route shields, warning plates, mile markers) so it reads at a glance.
6. Clicking a route (card or line) opens a detail panel: why it ranks where it does, risk by factor (wind, rain, snow,
   load), the highest-risk stretch, the difference from the recommended route, and a checkpoint timeline that flies the
   map to each point. On phones the panel is a bottom sheet.

## Quick start

```bash
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt     # macOS/Linux: .venv/bin/python
cd backend && ../.venv/Scripts/python manage.py runserver    # API on http://localhost:8000
cd frontend && npm install && npm run dev                    # UI on http://localhost:5173 (proxies /api to :8000)
```

- UI with bundled sample data, no backend: <http://localhost:5173/?mock=1>
- Tests: `cd backend && ../.venv/Scripts/python -m pytest -q` and `cd frontend && npm test`
- Production is one service: `npm run build` in `frontend`, then Django serves `frontend/dist` at `/` through WhiteNoise.

## Architecture

```
frontend/ (React, Vite, react-leaflet)          backend/ (Django, no database)
  PlanForm ── POST /api/plan ──────────────────▶ views.py      validates the request, maps errors to 400 / 502
  RouteList, RouteCard                           planner.py    checkpoints, ETAs, risk, ranking, heatmap
  MapView                                        risk.py       pure rules: thresholds, load rules, ranking key
    RoutePolyline, CheckpointMarkers             geo.py        haversine, interpolation along a line, offsets
    HeatmapOverlay (slider, play)                services.py   Nominatim/Photon, OSRM, Open-Meteo, with cache
```

`risk.py` and `geo.py` never touch the network, so the rules are unit tested directly. The planner tests fake every
outside service, so no test calls the network.

### Outside services (all free, no key)

| Need | Service | Notes |
|---|---|---|
| Geocoding | Nominatim, falling back to Photon | Cached per query |
| Routes | OSRM public demo server | `alternatives=3`; padded to 3 routes (see below); cached 6 h |
| Weather | Open-Meteo hourly forecast | Wind (mph), rain and snowfall (in/hr); batched, cached 30 min |
| Map tiles | Esri Light Gray Canvas (base + labels) | No key and no Referer needed; attribution shown. `VITE_TILE_URL` swaps the base |

## Risk rules

Each checkpoint gets the worst level of its wind, rain and snow. A load rule can then raise it, never lower it.

| Condition | Low | Moderate | High | Severe | No Travel |
|---|---|---|---|---|---|
| Wind (mph) | < 25 | 25–34 | 35–44 | 45–54 | ≥ 55 |
| Rain (in/hr) | < 0.10 | 0.10–0.25 | 0.25–0.50 | 0.50–1.00 | > 1.00 |
| Snow (in/hr) | < 0.5 | 0.5–1.0 | 1.0–2.0 | 2.0–3.0 | > 3.0 |

| Load rule | Result |
|---|---|
| Wind ≥ 55 mph, any load | No Travel |
| Wind 45–54 mph, load over 30,000 lb | No Travel |
| Wind 35–44 mph, load over 40,000 lb | Severe |

A shared boundary belongs to the higher level (25 mph is Moderate), except where the PDF says "above"
(rain over 1.00 and snow over 3.0 are No Travel).

## Recommendation

Each checkpoint covers the miles from the previous checkpoint up to itself; the destination is always the last
checkpoint, so the miles per level add up to the route distance. Routes are sorted by:

1. fewest **No Travel** miles (the PDF does not rank it; we treat it as worse than Severe),
2. fewest **Severe** miles,
3. fewest **High** miles,
4. lowest **average risk** (score 0–4 weighted by miles),
5. shortest **travel time**.

The first route is recommended. Each card explains its result in one line, e.g. _"Mostly low risk; 25.0 mi high (wind)
from mile 340."_

## Heatmap and slider

The heatmap is weather only (no load rules), so it describes the corridor, not the truck.

- **Data, once per plan:** the backend covers every route plus 30 miles to each side with a fixed 0.5° grid (about
  35 miles, about the resolution of a 2-day forecast) and returns a value for each cell and each hour 0–48. The value is a continuous index
  from 0 to 4: the whole part is the risk level, the fraction is how far into that level the weather is (30 mph of wind
  is 1.5). Calm weather (below 0.4) is not drawn.
- **Rendering:** because the cells form a regular grid, each hour becomes a small image. The index is interpolated
  between cell centres (bilinear, 8 pixels per cell) and only then coloured, so the gradient is smooth and every pixel
  uses the legend's colour for its own value. All 49 images are built once when the plan arrives (about 0.2 s).
- **Moving the slider** swaps one image URL. No request, no React re-render of the map, routes or markers. Play
  animates the hours at 4 frames per second.

## Assumptions and limits

- **Truck routing:** the public OSRM server uses a car profile, so times are car times. When OSRM returns fewer than
  3 routes, the backend asks for more through via points beside the midpoint, drops near-duplicates (within 2%) and
  routes more than 1.5× longer or slower than the fastest.
- **ETA:** proportional to distance along the route (`duration × mile / distance`), from OSRM's total duration.
- **Distance:** summed with the haversine formula along the route geometry.
- **Weather time:** the forecast hour nearest to the ETA. Forecasts reach about two weeks, so later departures are
  rejected with a clear message.
- **Rate limits:** Open-Meteo's free tier allows 600 locations a minute; one plan uses about 150. Weather is cached
  per grid cell for 30 minutes, so repeated plans in the same area are fast and free.
- **Free hosting:** the Render free instance sleeps after 15 idle minutes, and the first request after that waits for
  it to wake up. During the review window a scheduled GitHub Action ([`keep-warm.yml`](.github/workflows/keep-warm.yml))
  pings `/api/health` every 10 minutes; it only runs while the repository is public. To turn it off after the review:
  **Actions > keep-warm > Disable workflow**. The cache lives in memory, so a restart starts it empty.

## Errors

The API answers `{"error": "message"}` with **400** for bad input (unknown place, no route, invalid fields) and **502**
when an outside service fails. The UI shows the message and keeps the last good plan on screen.

## Deploy

[`render.yaml`](render.yaml) describes one free Render web service: it installs the Python requirements, builds the
React app, and runs `gunicorn` from `backend/`. One worker keeps a single shared cache. Render sets
`RENDER_EXTERNAL_HOSTNAME`, which is added to `ALLOWED_HOSTS`; `SECRET_KEY` is generated and `DEBUG` is `false`.

## Time spent

About 6 hours of the 16-hour budget; see [`docs/hours.md`](docs/hours.md).
