---
type: decision
summary: "Why the test setup caps workers, owns per-worker directories and installs Prisma into its own directories."
status: active
date: 2026-12-19
---

# Decision: test harness

Recorded 2026-12-19 from comments removed in PR #356 (`vitest.config.mts`, `vitest.setup.mjs`, `vitest.global-setup.mjs` (now `scripts/run-tests.ts`, `test.setup.mjs`, `test.global-setup.mjs`), `__tests__/`).

- Multi-version matrix runs take longer because every test shells out to Prisma, so the 120 s test timeout is passed on the command line (`scripts/run-tests.ts`); bun's 5 s default fails the generate tests.
- Every test file shells out to `prisma generate`, and most then launch a headless Chromium through mmdc. One worker per core thrashes a developer machine (16 cores = 16 browsers) and times out; CI only escaped it by having 2 to 4 cores. Four workers (`bun test --parallel=4`) hide the I/O wait.
- Windows gets one worker (`scripts/run-tests.ts`): under vitest it intermittently failed the whole run with a worker-RPC timeout even though every test passed. Files already run serially there, so one worker costs no wall-clock.
- Each worker owns its own temp directory (`tmp/test/w<pid>`, PR #320). Earlier, every worker wrote under one `tmp/test` and deleted it in its exit handler, so the first worker to finish removed schemas from under the others (`Could not load --schema ...: file or directory not found`). The shared parent is cleaned once by `scripts/run-tests.ts` after the run, not by each worker; `prisma/debug` is shared the same way.
- `scripts/run-tests.ts` installs (via `test.global-setup.mjs`) each Prisma version under test into its own directory, and the list it installs is the single source of truth the workers read (a second copy would drift). Tests used to run `bunx prisma@<version>`, but bunx keeps one cache directory per package@version and re-resolves into it, moving the tree aside to `.old-<hash>`; workers reading it at the time fail with `ENOENT ... /node_modules/prisma` or `could not determine executable to run`. Warming the cache is not enough because re-resolution can happen later. A directory we own is installed once and never rewritten.
- The Prisma CLI entrypoint is read from the package's own `bin` field: Prisma 5 to 7 ship it at `build/index.js`, Prisma 8 moved it to `dist/prisma.js`.
- Renderers mutate field names and fields in place, so tests that render twice (`usePrismaNames`, `showIndexes`) hand the renderer a fresh copy.
- The ULID test (`__tests__/issues/259.test.ts`) stays off the schema-driven e2e harness because `ulid()` only exists from Prisma 6 and CI also runs 5.22. It pins that the renderer never reads `field.default`.
- The mermaid v13 tests import v13 under an alias because the repo's own `mermaid` is v12, kept for types.
