---
'prisma-erd-generator': minor
---

The `eel` renderer finds an installed `@keonik/eel` package

After `eelPath` and `EEL_PATH`, the renderer resolves `@keonik/eel` from the project and runs its launcher, which fetches the native binary on first use. `npm i -D @keonik/eel` is now the whole setup; `eel` on `PATH` is still the last fallback. `@keonik/eel` is an optional peer dependency.
