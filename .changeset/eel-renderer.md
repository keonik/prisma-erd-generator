---
'prisma-erd-generator': minor
---

Add a `eel` renderer that draws the Mermaid diagram with the standalone eel binary

`renderer = "eel"` hands the same Mermaid ER text to [eel](https://github.com/keonik/eel), a ~3 MB native binary with its own layout and PNG encoder. No Puppeteer, no Chromium. It writes `svg`, `png`, `excalidraw`, `md` and `mmd`. Install it with `npm i -D @keonik/eel` (the generator finds it in `node_modules/.bin`), `cargo install eel`, or a release binary on `PATH`. `eelPath` or `EEL_PATH` override the lookup.
