---
'prisma-erd-generator': minor
---

Add a browser-free `mermaid-v13` renderer, with PNG output

`renderer = "mermaid-v13"` draws the same Mermaid diagram, crow's-foot notation included, using Mermaid v13's DOM-free engine, so there is no Puppeteer and no Chromium. It writes `svg`, `png`, `md` and `mmd`; `pdf` stays with the `mermaid` renderer.

On cal.com's public schema (148 entities, 234 relations), run through `prisma generate`, the generator reports about 0.23 s for the SVG and 1.4 s for a PNG. A cold `mmdc` call alone takes about 2 s for that SVG, and its install is 449 MB plus 597 MB of Chromium. The new path needs `mermaid@v13-beta` and, for PNG, `@resvg/resvg-js`, both optional peer dependencies (about 38 MB together). `er.layoutDirection` from a v12 `mermaidConfig` is mapped to v13's `direction` statement; other v12-only config keys are ignored by v13 without an error.

Two things make Mermaid's v13 SVG usable outside a browser. It styles itself with CSS custom properties and `color(from ...)` / `hsl(from ...)` expressions that resvg, librsvg and Inkscape cannot read, so the generator resolves them into plain attributes. The flattened SVG is pixel-identical to the original in Chrome on the region checked, and it is what this renderer writes for `.svg` too. PNG is rasterised with resvg using two bundled fonts, Arimo and Noto Emoji, because letting resvg scan system fonts took 25 s on a large schema.

v13 is a beta, so pin an exact version. Its layout resembles v12's but is not identical. See the README's Renderer section.
