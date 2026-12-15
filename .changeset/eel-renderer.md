---
'prisma-erd-generator': minor
---

Add a `eel` renderer that draws the Mermaid diagram with the standalone eel binary

`renderer = "eel"` hands the same Mermaid ER text to [eel](https://github.com/keonik/eel), a ~3 MB native binary with its own layout and PNG encoder. No Puppeteer, no Chromium, no extra npm packages. It writes `svg`, `png`, `excalidraw`, `md` and `mmd`. Point at the binary with `eelPath` or `EEL_PATH` if it is not on `PATH`.
