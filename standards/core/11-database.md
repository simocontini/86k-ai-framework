# DB — Database

| ID | Rule | Enforcement |
|---|---|---|
| DB-1 | The schema changes only through versioned, immutable SQL migrations (`migrations/NNNN_description.sql`) applied by a runner that records version, checksum and timestamp. `db push`-style sync commands are forbidden in every environment. | CI + review |
| DB-2 | Each migration runs in a transaction; exceptions (e.g. concurrent index creation) are marked and documented. | review |
| DB-3 | Migrations are expand/contract: add first (nullable columns, new tables, dual writes), remove in a later release, so the previous app version still works on the new schema (rollback stays possible). | CI (N-1 test where available) + review |
| DB-4 | CI applies all migrations to an empty database and to a fixture of the previous schema; a second run applies nothing. | CI |
| DB-5 | Constraints live in the database: foreign keys, `NOT NULL`, `CHECK`, unique and exclusion constraints. Application checks do not replace them. | review |
| DB-6 | Seeds are separate from migrations and run only in local/ephemeral environments behind an explicit flag. | review |
| DB-7 | Multi-tenant data carries the tenant key on every row and every query filters by it (row-level security where available). | tests + review |
| DB-8 | Audit-relevant tables are append-only; corrections are new rows, not updates. | review |
| DB-9 | Never run migrations or data fixes against a shared database without explicit human authorization (`SEC-A5`). | agents: hard rule |

The `new-migration` skill implements the full sequence.
