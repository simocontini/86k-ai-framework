# INF — Environments and infrastructure

| ID | Rule | Enforcement |
|---|---|---|
| INF-1 | A new developer (human or agent) gets a working environment with one command: Dev Container or `docker compose`, with the same database major version as production. | review (blueprint `devcontainer`) |
| INF-2 | The production platform is chosen in an ADR before the first deploy: provider, region, data residency, backups, cost ceiling, IaC tool. | review (blueprint `iac-adr`) |
| INF-3 | Every production resource is declared as code in `infra/`; nothing created by hand in a console survives a review. | review |
| INF-4 | Environments (dev, staging, production) differ only by configuration, never by code paths. | review |
| INF-5 | `apply`/`up`/`deploy` commands that change shared infrastructure run from CI after review, never from a laptop or an agent session. | keel-guard (ask), review |
| INF-6 | Infrastructure state is stored remotely with locking and encryption; never committed. | keel-check secrets, review |
| INF-7 | Secrets live in the platform's secret manager and are injected at runtime; IaC references them by name only. | keel-check secrets |
| INF-8 | Backups are automatic, encrypted and restored at least once per quarter in a test; the restore is documented. | review |
| INF-9 | Every plan (`terraform plan`, `pulumi preview`) is attached to the PR that changes `infra/`. | review |
