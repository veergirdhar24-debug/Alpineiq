# AlpineIQ

Ski resort maps and run suggestions for ten US states: Colorado, Utah, California, Wyoming, Montana, Idaho, Washington, Oregon, New Mexico and Vermont.

© 2026 Veerdil Girdhar

## What works in this first build

- **Home**: every resort on one US map, grouped into numbered circles when zoomed out, with search and a tab for your home state.
- **Mountain**: a resort's runs, lifts, parking, bus and shuttle stops and hotels on a 3D map. Filter by difficulty, or by "Fits me".
- **You**: the survey and preferences. A hard limit (the hardest run you want) and soft preferences (groomed, moguls, trees).
- **Plan**: builds a ski day, or a trip of up to 10 days from dates you pick, from the runs that fit you: warm-up, main part, last run, the lift that reaches each run, plus the closest parking and stop. An optional AI write-up turns it into a paragraph, and a hotel finder lets you describe what you want and picks the best match from the hotels on the map (see `worker/README.md`).
- **Live Conditions**: pick a resort to see its base-area weather now, snowfall over the last three days, and a seven-day forecast.
- **Resort Events**: pick a resort to get a link to its own website and an events search. There is no events feed yet, so no events are listed.
- **About**: what the app does and where its data comes from, linked from the footer.

## Run it

Live site: https://veergirdhar24-debug.github.io/alpineiq/ (once GitHub Pages is switched on for this repo: Settings, Pages, deploy from the `main` branch, root folder). Every push to `main` updates it.

To run it from your own computer instead, open `index.html` in Chrome or Edge. There is nothing to install. It needs an internet connection for the map.

## Home page photo

Put a photo you have the rights to at `assets/home.jpg` and it becomes the background behind the Home map. Without one, the page uses a plain dark background.

## Check it

```
npm run check
npm test
```

Both need only Node.js 22 or newer. GitHub runs them on every push (see the Actions tab).

## How it is put together

| File | Job |
| --- | --- |
| `src/scoring.js` | The scoring engine: eligibility gate, features, weights, reasons |
| `src/osm.js` | Reads runs, lifts, parking, stops and hotels from OpenStreetMap |
| `src/planner.js` | The day planner. No AI: it orders the runs that fit |
| `worker/` | The planning assistant, a Cloudflare Worker that writes the plan up |
| `src/config.js` | The assistant's address |
| `src/weather.js` | Reads the weather from Open-Meteo |
| `src/store.js` | Saves the skier's answers in the browser |
| `src/data/resorts.js` | The resort list for the ten states |
| `src/views/` | One file per tab |
| `tests/` | Tests for the three logic files |

There is no framework and no build step yet, so the page runs straight from the files.

## Rules this project keeps

- Unknown stays unknown. A missing difficulty, parking fee or website is shown as missing, never guessed.
- No resort statistics, hotel prices or availability are made up.
- No API keys in the page.
- Maps and scores are planning aids. They do not replace resort signs, closures or ski patrol.

## Not built yet

Resort match scores, an events feed, resort snow reports, live lift and trail status, lodging prices, full lift-to-lift routes, accounts, and the "Ski today" pick. Resort coordinates are approximate and need checking.

## Data and credits

- Map data © OpenStreetMap contributors, under the Open Database License (ODbL). Anything AlpineIQ derives from it must stay open under the same licence.
- Base map from OpenFreeMap (OpenMapTiles schema). Map engine: MapLibre GL JS.
- Weather data by Open-Meteo.com, under CC BY 4.0. Their free service is for non-commercial use; a commercial launch needs their paid plan.
- Elevation from Mapzen terrain tiles hosted on AWS Open Data.
- Run and lift data is fetched from the public Overpass API, which is a shared free service. Before launch this needs our own copy of the data.
