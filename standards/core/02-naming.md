# NAM — Naming

All code identifiers, file names, commit messages and rule documents are in **English**.
Domain terms that have no faithful English translation (legal or regulatory terms) MAY
keep the original word; record each such term once in the project glossary
(`docs/glossary.md`) with its meaning.

## Files

| ID | Rule | Enforcement |
|---|---|---|
| NAM-F1 | File names are `kebab-case`; dotted suffixes are allowed (`user.service.test.ts`, `vite.config.ts`). React components in `.tsx/.jsx` and their test/stories files MAY be `PascalCase` (`NoteList.tsx`, `AppShell.test.ts`); React hook files MAY be `useCamelCase` (`useNotesPage.ts`). | eslint `keel/filename-case` |
| NAM-F2 | One main export per file; the file is named after it (`calculate-page-count.ts` exports `calculatePageCount`). | review |
| NAM-F3 | Tests sit next to the code: `<name>.test.ts`. End-to-end tests live in `e2e/`. | review |

## Identifiers

| ID | Rule | Enforcement |
|---|---|---|
| NAM-1 | Variables and functions: `camelCase`. Types, interfaces, classes, enums, React components: `PascalCase`. Module-level constants: `UPPER_SNAKE_CASE`. | eslint `naming-convention` |
| NAM-2 | Functions start with a verb that states the effect: `get`/`find`/`list` (read, `find` may return nothing), `create`/`update`/`delete` (write), `calculate`/`compute` (pure computation), `parse`/`format`/`to<X>` (conversion), `validate`/`assert` (check), `build`/`make` (construct), `handle<Event>` (event handlers), `use<Thing>` (React hooks). | review |
| NAM-3 | Booleans start with `is`, `has`, `can`, `should`, `was`, `will`, `did`, `needs` or `allows`: `isActive`, `hasNotes`. Destructured parameters and variables keep the names of the contract they unpack, such as component props that follow DOM and React conventions (`disabled`, `open`, `asChild`). | eslint (typed mode) |
| NAM-4 | Names state meaning **and unit or scale** when ambiguous: `fileSizeBytes`, `timeoutMs`, `completionPercent` (0–100), `completionRatio` (0–1). | review |
| NAM-5 | No abbreviations except universal ones (`id`, `url`, `api`, `db`, `i18n`) and domain acronyms listed in the glossary. No single-letter names except `i/j` loop indexes and `_` for ignored values. | review |
| NAM-6 | Collections are plural (`notes`), maps say what they map (`notesById`). | review |
| NAM-7 | The same concept has the same name in every layer (DB column, API field, type, UI label key). When a legacy name must stay, the alias is documented and deprecated, never silently reused with a different meaning. | review |
| NAM-8 | Event props are `on<Event>` and their handlers `handle<Event>`. | review |

## Why

Names are the documentation agents read first. A misleading name (e.g. a field
called `addedNotes` that contains the *total* number of notes) causes
silent bugs that no linter can catch, so NAM-4 and NAM-7 are the most important
rules here, even though they are enforced by review.
