# The Hollow Tide

Отдельный прототип Drift Simulator находится в `drift/` и запускается по адресу `/drift/` при локальном запуске или после сборки Pages.

An original top-down dark fantasy roguelike. Runs in a modern browser with no external game engine.

## Run

For local development, run `npm start` (or `python -m http.server 8000`) and open `http://localhost:8000`. Serving the folder locally lets the browser load the game's JavaScript modules correctly. GitHub Pages serves the same static build directly on the web.

## Controls

- **WASD** move; **mouse** aim; **left click** fire.
- **Space** dash (briefly invulnerable); **E** spend five coins to heal when safe, or trade one health for a heavy strike near an enemy.
- **M** show the discovered floor map; **Esc** pause.
- Clear combat rooms to unseal the arches. Collect the relic in each treasure chamber. Break each depth's boss seal and enter the glowing arch to descend.

## Structure

- `src/main.js` — game loop, combat, room traversal, UI and hand-drawn canvas rendering.
- `src/data.js` — biome and relic catalogues.
- `src/style.css` — title, pause and result screens.
- `index.html` — responsive game shell.
- `version.json` — single source for the in-game version and build number.
- `.github/workflows/release-pages.yml` — validation, versioning, GitHub Release and Pages deployment.
- `scripts/` — static site build and semantic release metadata scripts.

The three depths, room layouts, encounters and relic choices vary between runs. Clear history is stored locally in the browser.

## GitHub publishing

Once the repository is pushed to GitHub, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. The workflow validates source, updates the release version, commits and tags the metadata, builds `dist/`, creates a GitHub Release and deploys Pages. Pushes to `main` produce patch releases; use the workflow's manual run to select a patch, minor or major bump. The first run keeps the initial `1.0.0` version.

The Pages URL is `https://<github-account>.github.io/the-hollow-tide/`. The repository must be public for free public Pages hosting. No token is stored in this project; GitHub Actions uses its built-in workflow token.
