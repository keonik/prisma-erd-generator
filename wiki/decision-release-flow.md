---
type: decision
summary: Releases go through changesets with OIDC publishing; docs-only PRs take the skip-changeset label, never an empty changeset.
status: active
date: 2026-12-14
---

# Decision: releases go through changesets

`RELEASING.md` holds the procedure. This page keeps the history behind it, as of 2026-12-14.

- 2021 to 2023: versioning was reworked several times (issues #12, #112). semantic-release broke when tags `v1.7.0` and `v1.8.0` pointed at commits on neither `main` nor `alpha` (issue #224, 2023).
- 2026-05-30: PR #277 removed `standard-version`, which only tagged locally and never published; that is why `2.4.0` and `2.4.1` exist as tags but were never released. Changesets became the only release path.
- 2026-05-30: PR #278 moved publishing to npm OIDC trusted publishing, with no `NPM_TOKEN`.
- 2026-08-25: PR #303 made CI fail a PR that changes shipped code without a changeset, after `sortFields` (PR #287) shipped in 2.4.4 with no changelog entry.
- 2026-08-25: PR #308 fixed the 3.0.1 publish. An empty changeset on `main` makes `changesets/action` stop without publishing.
- 2026-08-27: PR #311 added the `skip-changeset` label for docs- and CI-only PRs instead of empty changesets. CI reads the label live from the API, so adding it after the PR opens works.
- 2026-09-03: PR #330 paired changesets CLI v3 with `changesets/action` v2.

Rules that follow: add a changeset with `bunx changeset` for shipped changes; label everything else `skip-changeset`; never `changeset add --empty`. The "Version Packages" PR (#321, open since 2026-08-27 as of 2026-12-14) publishes when merged.

Related: [knowledge map](knowledge-map.md).
