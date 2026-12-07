# 0001 — Production platform and infrastructure as code

**Status:** Proposed · **Date:** YYYY-MM-DD · **Deciders:** @… · **Rules:** INF-2…INF-9, SEC-11

## Context
<Product, users, personal data handled, expected load, team skills, budget, compliance (GDPR, sector rules).>

## Decision checklist
Answer every line; "not applicable" needs a reason.

| Topic | Question | Answer |
|---|---|---|
| Region | Where do data and backups live? EU required for personal data of EU users? | |
| Compute | Containers on a managed service, PaaS, or VMs? Autoscaling? | |
| Database | Managed PostgreSQL version, point-in-time recovery, retention, restore test frequency | |
| Storage | Object storage for files, encryption, retention, access policy | |
| Secrets | Secret manager, rotation, who can read production secrets | |
| IaC tool | Terraform / OpenTofu / Pulumi / provider-native; remote state, locking, encryption | |
| Environments | dev (devcontainer), preview?, staging, production; data allowed in each | |
| Deploy | Pipeline steps, manual approval before production, rollback (N-1 app on N schema) | |
| Migrations | Who runs them, when, with which identity (`MIGRATION_ACTOR`) | |
| Observability | Logs, metrics, alerts, error tracking; retention and personal data in logs | |
| Network | Ingress, TLS, WAF/rate limiting, egress allowlist | |
| Access | SSO/MFA for the console, least privilege, break-glass procedure | |
| Cost | Monthly estimate, budget alerts | |

## Options
1. **<Option A>** — pros / cons
2. **<Option B>** — pros / cons

## Decision
<Platform, IaC tool, environments, pipeline.>

## Consequences
- Verification: `infra/` plan output attached to PRs; restore test recorded in `docs/runbooks/`; deploy approvals in the pipeline.
