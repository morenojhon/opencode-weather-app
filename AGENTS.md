# AGENTS.md

Bun CLI (Spanish UI) that shows the current temperature for saved cities via Open-Meteo: geocoding first, then forecast. Entrypoint is `index.ts` (menu loop); logic lives in `src/`.

## Commands

- `bun run dev` (or `bun run start`) — run the app.
- `bun run typecheck` — `bun check`, Bun's native checker (**not** `tsc`; don't swap in `tsc --noEmit`).
- `bun test` — store/api unit tests plus an integration test that spawns the CLI.
- `bun run build` — `bun build --compile ./index.ts --outfile dist/weather` (`.exe` on Windows; `dist/` is gitignored).
- Smoke test non-interactively by piping one answer per line: `@("3","Ottawa","1","9") | bun index.ts` (add city, show default weather, exit).

## Input quirk (read before touching prompts)

Bun's `readline/promises` hangs after the first `question()` when stdin is a pipe. `src/ui.ts` detects `!process.stdin.isTTY` and consumes all piped lines up front; keep that branch or the smoke test and binary automation break. `src/cli.test.ts` guards this.

## Layout

- `src/store.ts` — config at `~/.weather-cli/config.json`: `{ unit: "c" | "f", defaultCity: string | null, cities: City[] }`. Writes are atomic (tmp + rename); missing/corrupt/invalid config falls back to an empty config without deleting the file. `defaultCity` is a name resolved against `cities`, never a duplicated copy.
- `src/api.ts` — geocoding (`count=1&language=es&format=json`) then forecast (`current=temperature_2m`, plus `temperature_unit=fahrenheit` for `"f"`); 10 s abort signal; `fetch` is injectable via options for tests. The 7-day forecast uses `daily=temperature_2m_max,temperature_2m_min&forecast_days=7&timezone=auto` so the days follow the city's local time.
- `src/ui.ts` — menu matching the README exactly (options 1-9; 6 and 7 are the 7-day forecasts), weather cards, forecast card (max/min in yellow, first day labelled `hoy`), prompts, numbered-list helper. Menu and prompts are cyan, the temperature is yellow.
- `src/colors.ts` — ANSI helpers (`cyan`, `yellow`, `green`, `red`); no dependencies. Color switches off when `stdout` is not a TTY, `NO_COLOR` is set, or `TERM=dumb` (`FORCE_COLOR` overrides), so piped output and tests stay plain.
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
