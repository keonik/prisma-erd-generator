---
type: decision
summary: "Facts behind generate.ts: DMMF over engines, indexes and views read from schema text, Windows binary search, silent arm64 probe."
status: active
date: 2026-12-19
---

# Decision: generate pipeline details

Recorded 2026-12-19 from comments removed in PR #356 (`src/generate.ts`, `src/renderers/mermaid-v13.ts`).

- Prisma 5 to 7 pass the already-built DMMF to generators, so the generator relies on it instead of invoking engine binaries (the query engine is removed in Prisma 7). Pinned by `renders mapped fields without needing engine binaries` in `__tests__/dmmfInput.test.ts`.
- Prisma does not put non-unique indexes on the DMMF at all, only `@unique` and `@@unique` survive, so `extractIndexedFields` reads the schema text. The schema refers to fields by prisma names, so `markIndexedFields` must run before `mapPrismaToDb` rewrites them to `@map` values (`marks @map columns, whose index is declared under the prisma name`).
- Prisma's DMMF does not separate views from models, so view names are parsed from the schema text into `dml.views`.
- The `mmdc` search outside `node_modules/.bin` uses `find`, which does not exist on stock Windows, and a missing directory makes it exit non-zero, so a failed search is "not found", never a crash. Hoisted installs and monorepos put `mmdc` a couple of levels up.
- bun writes only `mmdc.exe` on Windows; npm and pnpm write `mmdc` and `mmdc.cmd`. `binaryCandidates` probes the variants so resolution does not depend on who installed. Pinned by `__tests__/binaryResolution.test.ts`.
- The mermaid CLI is resolved before hunting for a browser: the puppeteer config only exists to be handed to mmdc, so without mmdc its noise (including the arm64 `which chromium` probe) buries the real problem.
- The arm64 `which chromium` probe is only a courtesy: Puppeteer ships an arm64 build now (it did not for a long time, so Apple Silicon users had to supply one). Not finding `chromium` is the normal case and must stay silent, so puppeteer uses the browser it manages.
- The v13 renderer uses the same default config as the mermaid (CLI) renderer, so a diagram looks alike whichever engine drew it.
- v12's `er.layoutDirection` has no effect in v13, which wants a `direction` statement in the diagram. `withLayoutDirection` bridges it for image output only: `.md` and `.mmd` text goes to other mermaid versions that may not parse `direction`. An explicit `direction` in the diagram wins over the config.
- `@mermaid-js/mermaid-cli` text output (`.md`, `.mmd`) is rendered in-process and never touches the CLI or an engine; see [optional browser](decision-optional-browser.md) (#293, #176).
- A relation is rendered as many-to-many once, from the first model in order, and only when neither side has `relationFromFields`; a side with foreign keys is a one-to-many handled when that side is processed (issue 219).
- An installed `@keonik/eel` package ships `bin/eel.js`, which runs (and on first use downloads) the native binary, so the renderer runs that launcher through node. Pinned by `runs the installed package launcher through node` in `__tests__/eel.test.ts`.
