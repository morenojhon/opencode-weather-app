# AGENTS.md

Early-stage Bun CLI for weather lookup (Open-Meteo). `index.ts` is still `bun init` boilerplate; `README.md` describes intended behavior (Spanish menu, default city, saved city list, °C settings), not what is implemented yet.

## Commands

- `bun run typecheck` — runs `bun check`, Bun's built-in TS checker (**not** `tsc`; do not swap in `tsc --noEmit`).
- `bun index.ts` — run the app.
- `bun build --compile ./index.ts --outfile weather` — produce the single executable the project targets. No build script exists yet; add one to `package.json` if you change the entrypoint.
- No lint, formatter, or test setup exists. Don't introduce ESLint/Prettier/Jest unprompted; if tests are needed, use `bun test` (Bun-native, `*.test.ts`).

## TypeScript quirks (tsconfig is strict + unusual)

- `verbatimModuleSyntax` — type-only imports must be `import type { X } from ...`, otherwise the import is emitted and fails at runtime.
- `noUncheckedIndexedAccess` — `arr[0]` is `T | undefined`. Geocoding/forecast JSON parsing will hit this; narrow or throw instead of casting.
- `allowImportingTsExtensions` + `moduleResolution: "bundler"` — relative imports may include explicit `.ts`; they also resolve without extension.
- `typescript` is a `peerDependency` (`^7`), auto-installed by Bun. Do not move it to `devDependencies` or pin an older major.

## Domain notes

- Lookup is two HTTP calls: geocoding (`geocoding-api.open-meteo.com/v1/search`) then forecast (`api.open-meteo.com/v1/forecast`); both examples are in the README. Use `language=es` to match the UI.
- Keep user-facing strings in Spanish and preserve the menu layout in the README; it is the product spec.
- No persistence layer, settings module, or city storage exists yet — `index.ts` is the only source file. Don't assume config paths or file formats; decide and document them when implementing.
