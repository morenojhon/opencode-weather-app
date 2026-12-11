# AGENTS.md

Bun CLI (Spanish UI) that shows the current temperature for saved cities via Open-Meteo: geocoding first, then forecast. Entrypoint is `src/index.ts` (menu loop); logic is layered under `src/`.

## Commands

- `bun run dev` (or `bun run start`) — run the app.
- `bun run typecheck` — `bun check`, Bun's native checker (**not** `tsc`; don't swap in `tsc --noEmit`).
- `bun test` — unit tests for API, storage, presentation, utils and actions plus an integration test that spawns the CLI. All tests live under `test/`.
- `bun run test:watch` / `bun run test:coverage` — focused test loops and coverage.
- `bun run build` — runs the whole test suite first and **aborts if any test fails**, then compiles with `bun build --compile ./src/index.ts --outfile dist/weather` (`.exe` on Windows; `dist/` is gitignored).
- Smoke test non-interactively by piping one answer per line: `@("3","Ottawa","1","9") | bun src/index.ts` (add city, show default weather, exit).

## Input quirk (read before touching prompts)

Bun's `readline/promises` hangs after the first `question()` when stdin is a pipe. `src/presentation/input.ts` detects `!process.stdin.isTTY` and consumes all piped lines up front; keep that branch or the smoke test and binary automation break. `src/cli.test.ts` guards this.

## Layout

- `src/index.ts` — entrypoint: creates the prompter, handles SIGINT, renders the menu and dispatches options 1-9 to `src/actions/`.
- `src/actions/` — one file per user action (`getWeather`, `getForecast`, `addCity`, `removeCity`, `setDefaultCity`, `setUnit`, `listCities`); mutating actions return the updated `Config`.
- `src/presentation/` — `input.ts` (prompter + piped-stdin quirk), `menu.ts` (menu and settings rendering plus `parseMenuOption`), `output.ts` (weather/forecast cards, city list, success/warning/error messages).
- `src/storage/` — `configFile.ts` handles `~/.weather-cli/config.json`: `{ unit: "c" | "f", defaultCity: string | null, cities: City[] }`, atomic writes (tmp + rename, retried on Windows `EPERM`/`EBUSY`/`EACCES` locks), and fallback to an empty config without deleting missing/corrupt/invalid files. `defaultCity` is a name resolved against `cities`, never a duplicated copy. `citiesStorage.ts` holds find/add/remove/setDefault; `settingsStorage.ts` holds `setUnit`.
- `src/api/` — `client.ts` centralizes `fetch`, the 10 s abort signal and error messages (`fetch` is injectable via options for tests). `geocoding.ts` uses `count=1&language=es&format=json`; `weather.ts` uses `current=temperature_2m` (plus `temperature_unit=fahrenheit` for `"f"`) and `daily=temperature_2m_max,temperature_2m_min&forecast_days=7&timezone=auto` so the days follow the city's local time.
- `src/types/` — `City`, `Config`/`Unit`, `Weather`/`DailyForecast`, `MenuOption`.
- `src/utils/` — `constants.ts` (width, endpoints, timeout, forecast days), `format.ts` (temperatures and Spanish dates), `colors.ts`, `strings.ts` (`sameName` case-insensitive comparison).
- Menu matching the README exactly (options 1-9; 6 and 7 are the 7-day forecasts), weather cards, forecast card (max/min in yellow, first day labelled `hoy`), prompts, numbered-list helper. Menu and prompts are cyan, the temperature is yellow.
- `src/utils/colors.ts` — ANSI helpers (`cyan`, `yellow`, `green`, `red`); no dependencies. Color switches off when `stdout` is not a TTY, `NO_COLOR` is set, or `TERM=dumb` (`FORCE_COLOR` overrides), so piped output and tests stay plain.
- Tests live under `test/`, mirroring `src/` (`api/`, `actions/`, `presentation/`, `storage/`, `utils/`) plus `test/cli.test.ts`, which spawns `src/index.ts` with a temporary `HOME`. Shared fixtures, fake prompters, console capture, temp dirs and fetch stubs are in `test/helpers/`.
- `bunfig.toml` preloads `test/setup.ts`, which forces `NO_COLOR=1` and removes `FORCE_COLOR` so tests stay plain even on a TTY; color tests opt in explicitly.
- Actions accept an optional last `deps` argument (e.g. `AddCityDeps`) so tests can inject geocoding, forecast and storage functions; production callers omit it and get the real implementations.
- Saved coordinates are reused, so options 1 and 2 make only the forecast request per city.

## TypeScript quirks (tsconfig is strict + unusual)

- `verbatimModuleSyntax` — type-only imports must be `import type { X } from ...`, otherwise the import is emitted and fails at runtime.
- `noUncheckedIndexedAccess` — `arr[0]` is `T | undefined`; narrow (as done for geocoding results) instead of casting.
- `allowImportingTsExtensions` + `moduleResolution: "bundler"` — relative imports use explicit `.ts` extensions throughout.
- `typescript` is a `peerDependency` (`^7`), auto-installed by Bun. Do not move it to `devDependencies` or pin an older major.

## Conventions

- UI strings in Spanish; identifiers and comments in English.
- Colors: cyan for menus/prompts, yellow for temperature and warnings, green for success, red for errors.
- The README menu is the product spec: keep widths/labels and the 1-9 numbering (options 6 and 7 are the 7-day forecasts).
- No runtime dependencies — use Bun/Node built-ins (`fetch`, `node:fs/promises`, `node:readline/promises`) instead of adding libraries.
- No lint/formatter configured; don't add ESLint/Prettier unless asked.
