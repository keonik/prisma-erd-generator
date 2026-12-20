---
status: accepted
summary: Generated SVG uses plain text labels and flattened styles so it renders outside browsers; mermaid's browser-only defaults are not used.
governs:
  - src/generate.ts
  - src/renderers/mermaid-v13.ts
  - src/renderers/flatten-svg.ts
---

# Generated SVG renders outside browsers, not only in them

The `.svg` file is this generator's main product, and users open it in Inkscape, librsvg and ImageMagick (#245). Mermaid's defaults draw those as empty or black boxes, so the output is made portable even though that departs from stock mermaid.

## Rules

- `writeMermaid` and `writeMermaidV13` default `htmlLabels` to false, so labels are plain `<text>`, not HTML inside `<foreignObject>`. Browsers honour `<foreignObject>`; Inkscape, librsvg and ImageMagick skip it. A user opts back in with `htmlLabels: true` in `mermaidConfig`. Text and `<tspan>` output looks the same in a browser.
- `useMaxWidth: false` in `mermaidConfig` makes mermaid emit absolute dimensions. The default (true) gives `width="100%"` plus a `max-width` style, which also stops Inkscape rendering the file, so a user opening the SVG there should set it.
- `writeMermaidV13` runs `flattenSvg` for every output, SVG included, not only PNG. v13's CSS custom properties and relative colours are fine in a browser but leave the other viewers drawing black boxes.
- `flattenSvg` is only ever fed v13's own output, not arbitrary SVG. Missing pieces are a bug, so it throws on a colour expression it does not understand rather than guessing, and its evaluator is whitelisted to numbers, operators and channel keywords before it reaches `Function`.
- `flattenSvg` removes the CSS `drop-shadow` filter, which resvg cannot draw.

## Consequences

The v13 renderer needs the flatten step even where a browser could draw the raw SVG.
