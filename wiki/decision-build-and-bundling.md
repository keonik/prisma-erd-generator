---
type: decision
summary: "Optional peers are imported through a variable specifier and fonts are found via __dirname because tsup builds an iife."
status: active
date: 2026-12-19
---

# Decision: build and bundling constraints

Recorded 2026-12-19 from comments removed in PR #356 (`src/renderers/mermaid-v13.ts`, `tsup.config.js`).

- Optional peers (`mermaid` >= 13, `@resvg/resvg-js`) are imported through a variable specifier so bundlers leave them alone. tsup's iife build otherwise follows the import into resvg and fails on its per-platform native binaries, and mermaid is far too large to inline.
- Font lookup uses `__dirname`, not `import.meta.url`. `dist/index.js` is the iife build, where `import.meta` is empty. tsup's shims (`shims` in `tsup.config.js`) define `__dirname` for the esm build, which is the one that needs the shim.
- Fonts live next to `dist/` in the published package and next to `src/` in a checkout; the lookup walks up until it finds them.
