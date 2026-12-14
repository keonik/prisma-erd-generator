---
type: decision
summary: Since 3.0 the mermaid CLI and Chromium are optional peers; text output needs no browser.
status: active
date: 2026-12-14
---

# Decision: the browser is optional

Rendering an image shells out to the mermaid CLI (`mmdc`), which drives a headless Chromium through puppeteer. That stack caused more issues than anything else (see [install and platform failures](problem-install-and-platform.md)).

- 2026-08-25, 3.0.0: PR #298 made `@mermaid-js/mermaid-cli` an optional peer dependency (issues #176, #293). `.md` and `.mmd` output needs no browser; images need `@mermaid-js/mermaid-cli` and `puppeteer` installed by the user, and a missing CLI fails with a message naming the package.
- 2026-08-25, 3.1.0: PR #309 writes plain SVG text instead of embedded HTML, so other SVG viewers can open the file (issue #245).
- 2026-08-27, 3.2.0: PR #313 added the `renderer` option and a browser-free `graphviz` renderer on the optional `@hpcc-js/wasm-graphviz` (issue #102). It writes no raster formats and has no crow's-foot notation (`README.md`, Renderer).
- 2026-12-13: issue #348 tracks dropping Chromium altogether. PRs #349 (`mermaid-v13`, Mermaid 13's DOM-free engine) and #350 (`diagrid`, a standalone binary) are open, not merged, as of 2026-12-14. Open questions are listed in #348: PDF output, `mermaidConfig` parity, Windows and Linux testing, and whether to change the default renderer.

As of `keonik/prisma-erd-generator@725fc9d`, `src/generate.ts` registers two renderers, `mermaid` (the default) and `graphviz`.

Related: [Prisma support](decision-prisma-support.md).
