---
'prisma-erd-generator': minor
---

Add a `diagrid` renderer that draws the Mermaid diagram with the standalone diagrid binary

`renderer = "diagrid"` hands the same Mermaid ER text to [diagrid](https://github.com/keonik/diagrid), a ~3 MB native binary with its own layout and PNG encoder. No Puppeteer, no Chromium, no extra npm packages. It writes `svg`, `png`, `excalidraw`, `md` and `mmd`. Point at the binary with `diagridPath` or `DIAGRID_PATH` if it is not on `PATH`.
