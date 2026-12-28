---
type: problem
summary: "Dependency fixes waiting on upstream, and the workarounds to remove when they land."
status: active
date: 2026-12-28
---
# Recurring problem: dependency holds

Checked on every security run by the `dependencies` skill. Add a row in the same PR that adds a workaround or accepts an unfixed finding. When a hold clears, the PR that removes the workaround moves its row to Cleared with the date and PR. Every row below is dev-only: `bun audit --prod` is clean.

## Open
| Hold | Since | Why | Check | When it clears |
| --- | --- | --- | --- | --- |
| effect <=3.22.0 (high) | 2026-12-21, `keonik/prisma-erd-generator@fe6836d` | `@prisma/config` pins `effect` to exactly 3.20.0 through `prisma` 7.10.1; the newest `prisma` 7.x is 7.10.1, and Prisma 8 is blocked ([Prisma support](decision-prisma-support.md)) | `bun info prisma@7 version` and `bun audit` | Nothing to remove; bump `prisma` to the release whose `@prisma/config` pins a fixed `effect`, then rescan |
| tmp <0.2.6 (high, low) | 2026-12-21, `keonik/prisma-erd-generator@fe6836d` | `all-contributors-cli` 6.26.1 reaches `tmp` 0.0.33 through `inquirer` 7 and `external-editor`; the fix is two majors away and the latest `all-contributors-cli` (7.0.4) is a major | `bun why tmp` and `bun audit` | Nothing to remove; move `all-contributors-cli` to a release that drops `external-editor`, then rescan |
| katex <0.18.2 (low) | 2026-12-21, `keonik/prisma-erd-generator@fe6836d` | `@mermaid-js/mermaid-cli` 11.16.0 brings `mermaid` 11, which declares `katex` ^0.16; the fix is in 0.18 | `bun why katex` and `bun audit` | Nothing to remove; `@mermaid-js/mermaid-cli` 12 ships on `mermaid` 12 (seen 2026-12-28), but it is a major and the peer range is ^11.0.0, so move to it in its own change, then rescan |
| esbuild >=0.27.3 <0.28.1 (low) | 2026-12-21, `keonik/prisma-erd-generator@fe6836d` | `tsup` 8.5.1 declares `esbuild` ^0.27; the fix is 0.28, which that range excludes | `bun why esbuild` and `bun audit` | Nothing to remove; `tsup` 9.0.0 declares `esbuild` ^0.28.2 (seen 2026-12-28), but it is a major, so move to it in its own change, then rescan |
| mysql2 <=3.24.6 (high) | 2026-12-28, `keonik/prisma-erd-generator@05946da` | `prisma` 7.10.1, the newest 7.x, pins `mysql2` to exactly 3.24.4; the fix is 3.25.0. The generator never imports `mysql2` | `bun info prisma@7 version` and `bun why mysql2` | Nothing to remove; bump `prisma` to the release that pins `mysql2` 3.25.0 or later, then rescan |

## Cleared
| Hold | Cleared | By |
| --- | --- | --- |
