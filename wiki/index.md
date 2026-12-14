# Wiki index

Agent memory for this repo: short, interlinked pages that future sessions read before working here. Seeded 2026-12-14 at `keonik/prisma-erd-generator@725fc9d`. Not published to npm: `package.json` `files` ships only `dist`.

## Start here

- [Where knowledge lives](knowledge-map.md): which doc, issue or PR answers which question.

## Decisions

- [Releases go through changesets](decision-release-flow.md): changeset per PR, `skip-changeset` label, OIDC publish, never an empty changeset.
- [The browser is optional](decision-optional-browser.md): mermaid CLI and Chromium became optional peers in 3.0; browser-free renderers since.
- [Supported Prisma versions](decision-prisma-support.md): 5 to 7 tested at each major's floor; Prisma 8 is blocked.

## Recurring problems

- [Install and platform failures](problem-install-and-platform.md): Chromium, Windows paths, package managers and silent failures, the largest issue cluster.
- [Name mapping](problem-name-mapping.md): `@map`, `@@map` and unusual names producing wrong or invalid diagrams.
- [Doc drift](problem-doc-drift.md): where the docs disagree with the code, found 2026-12-14.

## Conventions

- One page per thing: a decision, a recurring problem or a subsystem. Link related pages.
- Cite sources (issues, PRs, docs); don't copy them. If a fact lives in `README.md`, `RELEASING.md` or a workflow comment, link to it.
- Date every claim and cite `keonik/prisma-erd-generator@<sha>` for claims about code. Never write a bare "currently".
- When something changes, add a new dated claim and mark the old one _superseded_. Leave the old text as written.
- Public repo: nothing personal or host-specific.
- A PR that only touches `wiki/` needs the `skip-changeset` label (see [release flow](decision-release-flow.md)).
