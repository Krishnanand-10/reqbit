# Spec: `http-runner`

## ADDED Requirements

### Requirement: Fetch Execution & Telemetry
The runner MUST execute HTTP requests via `fetch`, measure elapsed time using `performance.now()`, compute UTF-8 response byte size, normalize response headers, and return an immutable `ResponseSnapshot`.

#### Scenario: Execute GET request and capture telemetry
- **WHEN** `execute(request)` succeeds with status `200` and JSON body
- **THEN** it returns a `ResponseSnapshot` with `status: 200`, `ok: true`, normalized headers, `durationMs >= 0`, and exact `sizeBytes`

### Requirement: Domain Event Emission & Cancellation
The runner MUST emit `http.in_flight` before sending, `http.completed` on response, and `http.failed` on network/abort errors, respecting `options.signal` and `options.timeoutMs`.

#### Scenario: Emit events and handle abort
- **WHEN** a request fails due to abort or network error
- **THEN** `http.in_flight` and `http.failed` events are emitted and the promise rejects
