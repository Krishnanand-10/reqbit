# Proposal: Slice 03 — `http-runner`

## Summary
Implement `@reqbit/http-runner` as a `fetch`-based `HttpRunnerPort` adapter with `performance.now()` timing telemetry, byte-size calculation, `AbortController` cancellation/timeout, and `DomainEventBus` event emission.

## Scope
- `packages/http-runner` package setup (`@reqbit/contracts` only)
- `createHttpRunner(deps)` with injectable `fetchFn`, `nowFn`, and optional `eventBus`
- Vitest unit tests with mocked `fetch`
