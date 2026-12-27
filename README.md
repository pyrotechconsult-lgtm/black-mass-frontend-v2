# black-mass-frontend-v2

Version 2.0.0. Operator client for the BlackMass-SMELT AI digital twin: HTML5, responsive CSS, modular JavaScript and Three.js.
All calculation runs in the Python API (`black-mass-backend-v2`). **SYNTHETIC / UNCALIBRATED: not for operating decisions.**

## Run locally

```bash
npm ci
API_BASE_URL=http://localhost:8000 npm run build     # PowerShell: $env:API_BASE_URL="http://localhost:8000"; npm run build
python serve.py                                      # http://localhost:5173
```

`npm run dev` rebuilds on change. `npm test` runs unit tests. `python tests/e2e/browser_check.py` runs the browser check against a live API.

## Deploy on Render (Static Site)

| Setting | Value |
|---|---|
| Build command | `npm ci && npm run build` |
| Publish directory | `dist` |
| Environment | `API_BASE_URL` = exact HTTPS origin of the backend |

`API_BASE_URL` is compiled into public JavaScript. Never place a secret in it. After changing it, trigger a new build.

## Views

Overview, plant flowsheet, furnace (3D and section), control, design and operation, charge and blending, process trends, balance book, heat and refractory, gas and dust, economics and scenarios, report, slag and alloy, reactions, estimation and model, validation, literature and gaps.
One time cursor drives every view. Drag on a trend to zoom all trends. Each chart offers a table, CSV and image.

## Compatibility

Client 2.0.x needs API `v1`, backend 2.0.x. Licences of bundled packages: `THIRD_PARTY.md`.
