---
status: accepted
summary: Lint, format, type check and tests run on Bun's built-in `bun lint`, `bun fmt`, `bun check` and `bun test`; oxlint, oxfmt and vitest are not dependencies.
governs:
  - package.json
  - bunfig.toml
  - .oxlintrc.json
  - .oxfmtrc.json
  - scripts/run-tests.ts
  - test.setup.mjs
  - test.global-setup.mjs
  - .github/workflows/ci.yml
---

# Bun's own tools run lint, format, types and tests

Bun 1.5 reads the existing `.oxlintrc.json` (including the `local/no-comments` JS plugin) and `.oxfmtrc.json`, so the rules and style did not change and the standalone packages went away. Do not add oxlint, oxfmt or vitest back.

## Rules

- `lint`, `format` and `check` scripts call `bun lint`, `bun fmt` and `bun check`; a script named like the built-in is what the bare command runs.
- `bun check` covers `tsconfig.json` (`src`) only; `tsup` still needs `typescript` for declarations.
- `bun test` has no global setup or worker cap, so `scripts/run-tests.ts` installs the Prisma versions, runs `bun test --parallel=4 --timeout=120000` (one worker on Windows; Bun's 5 s default is too short, and bunfig has no timeout key) and cleans `tmp/test` afterwards. Tests import `bun:test`, and `test.setup.mjs` is its preload (`bunfig.toml`).
