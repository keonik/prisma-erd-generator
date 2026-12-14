---
type: problem
summary: Where the docs disagreed with the code or history on 2026-12-14.
status: active
date: 2026-12-14
---

# Recurring problem: doc drift

Found 2026-12-14 at `keonik/prisma-erd-generator@725fc9d`. Fix one when you touch it, then strike it here with a dated note.

| Doc | Says | The code or history says |
| --- | --- | --- |
| `CONTRIBUTING.md` | `npm install`, `npm run dev`, `npm run test`; "maintainers can use `npm run release` to publish" | bun since PR #304 (2026-08-25). `release` runs `changeset`, which only adds a changeset; publishing happens when the Version Packages PR merges (`RELEASING.md`) |
| `README.md`, Versions | "Prisma >=5 use 3.x.x" | peer range stops at `^7.0.0`; Prisma 8 is unsupported (issue #315) |
| pinned issue #276 | the formatter "stayed on biome" | PR #332 (2026-09-15) replaced biome with oxfmt |
| issue #348 | "Done in the first PR: `renderer = "mermaid-v13"`" | PR #349 is open; `src/generate.ts` registers only `mermaid` and `graphviz` |
| `.github/dependabot.yml` comment (PR #331, 2026-11-17) | the bun run errors, so it "yields no dependency PRs" | Dependabot opened bun PRs after it: #339 to #342 merged 2026-11-18 to 2026-11-20, and #343 to #347 opened 2026-12-01 |

Related: [knowledge map](knowledge-map.md).
