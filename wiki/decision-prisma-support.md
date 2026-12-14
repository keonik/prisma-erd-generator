---
type: decision
summary: Prisma 5 to 7 are supported and tested at each major's floor; Prisma 8 is blocked on its missing generate command.
status: active
date: 2026-12-14
---

# Decision: supported Prisma versions

As of `keonik/prisma-erd-generator@725fc9d` (2026-12-14), the `@prisma/client` peer range is `^5.0.0 || ^6.0.0 || ^7.0.0`. CI tests 5.22.0, 6.15.0, 7.0.0 and 7.10.0, each on Ubuntu, Windows and macOS with Node 20 and 22 (`.github/workflows/ci.yml`, job `smoke-test`). The floors of each major plus the newest stable are tested, not every minor.

Each Prisma major has needed work here:

| Prisma | What changed | Where |
| --- | --- | --- |
| 4 | `@prisma/sdk` renamed `@prisma/internals` | issue #105 (2022) |
| 5 | version bump | issue #220 (2023) |
| 6 | version bump | issue #249 (2025-01) |
| 7 | matrix added | PR #265 (2025-11-22) |
| 8 | **blocked**: no `prisma generate`, no stable `@prisma/generator-helper@8` | issue #315 (opened 2026-08-27, open as of 2026-12-14) |

Prisma 8 is not a version bump. The generator is a `generatorHandler` that `prisma generate` hands the DMMF to, and Prisma 8's CLI has no `generate` command; it emits a `contract.json` instead. Supporting it means a new entry point that reads that contract, once Prisma 8 is stable (issue #315). Don't add an 8.x RC to the CI matrix.

"Could not parse datamodel" reports had mixed causes: spaces in folder paths (#24), a Prisma version older than the package expected (#66), and one closed without a cause (#247).

Related: [optional browser](decision-optional-browser.md), [doc drift](problem-doc-drift.md).
