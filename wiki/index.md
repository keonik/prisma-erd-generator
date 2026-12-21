# Wiki index

Agent memory for this repo: short, interlinked pages that future sessions read before working here. Seeded 2026-12-14 at `keonik/prisma-erd-generator@725fc9d`. Not published to npm: `package.json` `files` ships only `dist`.

## Start here

- [Where knowledge lives](knowledge-map.md): which doc, issue or PR answers which question.

## Decisions

- [Releases go through changesets](decision-release-flow.md): changeset per PR, `skip-changeset` label, OIDC publish, never an empty changeset.
- [The browser is optional](decision-optional-browser.md): mermaid CLI and Chromium became optional peers in 3.0; browser-free renderers since.
- [Supported Prisma versions](decision-prisma-support.md): 5 to 7 tested at each major's floor; Prisma 8 is blocked.
- [Graphviz renderer](decision-graphviz-renderer.md): browser-free, SVG and DOT only, splines edges.
- [Build and bundling](decision-build-and-bundling.md): variable-specifier imports and `__dirname` under tsup's iife build.
- [Test harness](decision-test-harness.md): worker caps, per-worker directories, owned Prisma installs.
- [Generate pipeline details](decision-generate-pipeline.md): DMMF over engines, schema-text indexes and views, Windows binary search.

## Recurring problems

- [Install and platform failures](problem-install-and-platform.md): Chromium, Windows paths, package managers and silent failures, the largest issue cluster.
- [Name mapping](problem-name-mapping.md): `@map`, `@@map` and unusual names producing wrong or invalid diagrams.
- [Doc drift](problem-doc-drift.md): where the docs disagree with the code, found 2026-12-14.
- [Dependency holds](problem-dependency-holds.md): fixes waiting on upstream, rechecked on each dependency security run.

## Conventions

Pages follow the `wiki` skill (keonik/skills). Cite code as `keonik/prisma-erd-generator@<sha>`. A PR that only touches `wiki/` needs the `skip-changeset` label (see [release flow](decision-release-flow.md)).
