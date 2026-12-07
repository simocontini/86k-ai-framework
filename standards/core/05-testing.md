# TST — Testing

| ID | Rule | Enforcement |
|---|---|---|
| TST-1 | Domain functions (`domain/`) MUST have unit tests covering normal cases, boundaries and invalid input. | review + coverage report |
| TST-2 | For a feature or bug fix, write the failing test first (test-first), then the implementation. For a bug, the test reproduces the bug. | review (workflow state 3) |
| TST-3 | Before refactoring untested code, add a characterization test that freezes current behaviour (`CPX-R2`). | review |
| TST-4 | Every API endpoint has integration tests against a real, disposable database for: success, validation error, unauthenticated, unauthorized (other tenant/role), not found, conflict where applicable. | review + CI |
| TST-5 | Critical user flows (login, the main business flow of each role) have end-to-end tests. | CI |
| TST-6 | Calculations with legal or financial impact have golden tests: fixed inputs, expected outputs checked into the repo, compared exactly. | review |
| TST-7 | Tests MUST NOT be skipped, deleted, weakened or marked as expected failures to make CI green. A flaky test is fixed or quarantined through an issue with an owner and a date. | review (agents: hard rule) |
| TST-8 | Tests are deterministic: no real network, no shared database, no wall clock (inject `now`), no random without seed. | review |
| TST-9 | Test names describe behaviour: `it("rejects a payslip when the month is closed")`. | review |
| TST-10 | The full suite runs in CI on every pull request and blocks the merge. | ci-policy (`requiredCommands`) |

## Test pyramid

| Level | Target | Speed | Where |
|---|---|---|---|
| Unit | domain functions, parsers, formatters | ms | next to the code |
| Integration | services + repositories + HTTP, real DB in a container | s | `*.test.ts` in the API package |
| Contract | OpenAPI examples, generated code freshness, backward compatibility | s | CI |
| End-to-end | role-based critical flows in a browser | min | `e2e/` |

UI components are tested through their domain functions and hooks; snapshot tests
of markup are discouraged (they break on every style change and test nothing).
