# ERR — Errors, logging and observability

| ID | Rule | Enforcement |
|---|---|---|
| ERR-1 | Expected failures (validation, not found, conflict, forbidden) are typed results or domain errors mapped to the HTTP problem response (API-4); unexpected failures are thrown and handled by one central handler. | review |
| ERR-2 | Never swallow an error: an empty `catch` or a `catch` that only logs and continues needs a comment explaining why it is safe. | review |
| ERR-3 | Logs are structured (JSON) with level, message, request id and context ids; no `console.log` in application code. | eslint `no-console` |
| ERR-4 | Every request has a correlation id propagated to logs and to outgoing calls. | review |
| ERR-5 | Timeouts on every outgoing call; retries only for idempotent operations, with backoff and a limit. | review |
| ERR-6 | User-facing messages say what happened and what to do next, without blaming the user and without internal details. | review |
| ERR-7 | Health endpoint and basic metrics (request rate, error rate, latency) exist before the first production deploy. | review |
