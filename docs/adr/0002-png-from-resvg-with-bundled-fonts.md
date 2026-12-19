---
status: accepted
summary: mermaid-v13 PNGs are drawn by resvg with only the two bundled fonts, scaled to a pixel budget; the SVG stays the lossless output.
governs:
  - src/renderers/mermaid-v13.ts
---

# PNG output uses resvg with bundled fonts and a pixel budget

`writeMermaidV13` rasterises with resvg instead of a browser, so a PNG needs no Chromium.

## Rules

- `loadSystemFonts` stays false in the resvg options. With it on, resvg scans every installed font for each glyph fallback: 25 s on a 148-entity schema, against under a second with the two bundled fonts.
- `pngZoom` renders at 2x unless the raster would exceed the pixel budget, then scales down. resvg allocates width x height x 4 bytes and a large schema can lay out at tens of thousands of pixels per side, which would ask for gigabytes. The SVG is the lossless output; the PNG is the lossy one.
