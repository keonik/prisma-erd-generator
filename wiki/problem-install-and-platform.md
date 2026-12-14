---
type: problem
summary: "Chromium, Windows paths, package managers and silent failures: the largest cluster of issues, grouped by cause."
status: active
date: 2026-12-14
---

# Recurring problem: install and platform failures

Most issues ever opened here are about getting an image out at all, not about the diagram. Grouped from the issue history on 2026-12-14:

| Cause | Issues | What helped |
| --- | --- | --- |
| Chromium and puppeteer: Docker, WSL, ARM64, install timeouts, missing package | #27, #28, #53, #65, #183, #216, #260 | 3.0 made the browser optional ([decision](decision-optional-browser.md)); PR #318 (2026-08-27) stopped warning about a missing Chromium on Apple Silicon |
| Mermaid CLI not found under Yarn PnP, pnpm, workspaces | #104, #147, #203 | the `mmdcPath` option and the Yarn 3+ script in `README.md` |
| Windows paths: spaces, many models, engine path, shims | #1, #2, #16, #113, #234, #252 | PR #305 (2026-08-25) found the CLI on Windows when bun installed it; CI runs `windows-latest` |
| No output, or a failure with no message | #8, #10, #36, #99, #144, #250 | `ERD_DEBUG=true` (`README.md`, Debugging); #250 found `execSync` hid the CLI's stderr |
| Mermaid upgrades changing output | #98, #189, #199 | pin and test mermaid upgrades; check a rendered SVG, not only that the file exists |

When triaging a new report, first ask for the output format and `ERD_DEBUG=true` logs. If it fails on `.svg` but `.md` works, it belongs to this cluster, not to the diagram code. `README.md`'s Issues section gives users the same fallback.

Related: [optional browser](decision-optional-browser.md), [knowledge map](knowledge-map.md).
