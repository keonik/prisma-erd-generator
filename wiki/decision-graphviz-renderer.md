---
type: decision
summary: "The graphviz renderer exists to avoid the browser: SVG and DOT only, splines edges, plainer than mermaid."
status: active
date: 2026-12-19
---

# Decision: the graphviz renderer

Recorded 2026-12-19 from comments removed in PR #356 (`src/renderers/graphviz.ts`).

- The mermaid path needs a real browser: mermaid lays out with `getBBox()`, so text measurement needs a DOM, which is why `mmdc` ships Chromium (~470 MB). Graphviz does its own layout in WASM: about 2 MB, no browser, no system packages, the same in a container. See [optional browser](decision-optional-browser.md).
- The trade is a plainer diagram. Graphviz has no crow's-foot notation, so cardinality is shown by arrowheads and the relation label, not ER notation.
- Edges use `splines=true`, not `ortho`. Graphviz's orthogonal router does not place edge labels well, leaving relation names stranded in whitespace away from their edge, and right-angled edges read as ambiguous about which box they end on.
- Output is SVG and DOT only. Graphviz's WASM build lays out to SVG and DOT; raster output would mean rasterising the SVG ourselves, which is the browser dependency this renderer exists to avoid, so `.png` and `.pdf` stay mermaid-only. Pinned by the test `rejects an output format the renderer cannot produce` in `__tests__/renderer.test.ts`.
- Both sides of a relation carry a field pointing at the other; the renderer draws one edge per relation. Pinned by `draws one edge per relation, not one per side`.
