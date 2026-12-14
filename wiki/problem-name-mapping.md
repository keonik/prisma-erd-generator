---
type: problem
summary: "@map, @@map and unusual names have produced wrong or invalid diagrams more than once."
status: active
date: 2026-12-14
---

# Recurring problem: name mapping

The diagram uses database names (`@map`, `@@map`) by default, and names with spaces, dots or special characters are not valid mermaid identifiers. This area has regressed more than once.

| Issue | Problem | Fix |
| --- | --- | --- |
| #7 (2021) | output ignored `@map` and `@@map` | closed 2021-10-15 |
| #73, #127, #129, #174 | spaces and special characters in table or column names made invalid mermaid | #127 fixed (2023); #129 `wontfix` for mapped columns with special characters |
| #114, #138 | `@map` on a foreign key renamed the primary key | closed 2022-11-18; PR #149 tightened the match, still by substring |
| #212 | dots in a mapping broke generation | closed 2023-08-22 |
| #288 | `@map` on a field whose name ends with another field's name (`user_id` and `id`) renamed the wrong field: #138's fix was incomplete | PR #289 (`keonik/prisma-erd-generator@b834e77`, 2026-07-07) reads `field.dbName` instead of matching substrings |

Lessons as of 2026-12-14:

- Read names from the DMMF (`dbName`, `name`); never match them by substring.
- `usePrismaNames` (PR #296, 3.0.0) draws schema names instead of database names, for users who want neither.
- Add a test schema in `prisma/` for any name shape a report brings in; the suite runs every schema against every Prisma major in the matrix.

Related: [knowledge map](knowledge-map.md).
