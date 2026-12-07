# Per iniziare

Adozione del framework in un progetto (v0.1, passi manuali; un comando `init` arriva con la v0.2).

## 1. Installazione
```
pnpm add -D "@86k/ai-framework@github:simocontini/86k-ai-framework#v0.1.0" eslint typescript
```
La CI deve poter leggere la repo privata (deploy key o token a grana fine).

## 2. Copiare i template
| Da `node_modules/@86k/ai-framework/templates/` | Nel progetto |
|---|---|
| `AGENTS.md` | `AGENTS.md` — compilare il paragrafo del progetto e le regole specifiche |
| `CLAUDE.md` | `CLAUDE.md` |
| `eslint.config.mjs` | `eslint.config.mjs` |
| `framework/*` | `.framework/` |
| `github/workflows/ci.yml` | `.github/workflows/ci.yml` |
| `github/pull_request_template.md` | `.github/pull_request_template.md` |
| `github/CODEOWNERS` | `.github/CODEOWNERS` (sostituire `@OWNER/tech-leads`) |
| `adr/0000-template.md` | `docs/adr/0000-template.md` |

Replit: tenere `replit.md` corto, con prima riga `Read AGENTS.md first: it is the project constitution.`
Skill: copiare `skills/*` in `.agents/skills/` (Replit, Codex) e in `.claude/skills/` (Claude Code) finché non arriva il plugin.

## 3. Aggiungere gli script previsti dal profilo
`typecheck`, `lint` (`eslint .`), `test`, `test:e2e`, `codegen`, `db:migrate` nel `package.json` radice.

## 4. Primo avvio su codice esistente
```
pnpm exec 86k-check dependencies --init     # approva le dipendenze attuali come baseline
pnpm exec 86k-check all --base origin/main
pnpm run lint
```
Errori di lint sul codice esistente: **non** disattivare le regole. Correggerli (skill `refactor-complexity`)
oppure aggiungere un'eccezione per percorso in `eslint.config.mjs`, motivata da un ADR con data di scadenza.

## 5. Proteggere main
Protezione del branch `main`: controllo `CI / verify` obbligatorio, una review approvata, review dei CODEOWNERS.

## Riferimento dei controlli
| Comando | Blocca quando |
|---|---|
| `86k-check ci-policy` | i workflow usano tag invece di SHA, permessi in più, eventi privilegiati, segreti inoltrati, `continue-on-error`, o manca un comando obbligatorio |
| `86k-check dependencies` | è stata aggiunta una dipendenza senza approvazione (`--verify-registry` verifica anche che esista su npm) |
| `86k-check docs` | è cambiato codice senza documentazione e senza `Docs-Impact: none - <motivo>` |
| `86k-check secrets` | le righe aggiunte sembrano credenziali, o sono committati file di chiavi/env (`--all` analizza tutta la repo) |
| `eslint` | complessità, dimensioni, nomi, confini fra livelli, JSDoc mancante, costrutti insicuri |
