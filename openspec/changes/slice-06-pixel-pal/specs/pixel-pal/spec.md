# Spec: `pixel-pal`

## ADDED Requirements

### Requirement: Event-Driven Creature Moods
The pixel pal engine MUST transition moods in response to `DomainEvent`s (`http.in_flight` -> `sprint`, `2xx` -> `celebrate`, `4xx` -> `sweat`, `5xx`/failure -> `panic`) and settle back to `idle` then `nap` on `tick(nowMs)`.

#### Scenario: React to HTTP lifecycle events
- **WHEN** `http.in_flight` is followed by `http.completed` with status `200` and `500`
- **THEN** the mood transitions `sprint` -> `celebrate` -> `panic` and queues corresponding toasts

### Requirement: Reduced Motion & Toast Expiry
The engine MUST freeze `frameIndex` at `0` when `reducedMotion` is enabled and automatically expire toasts on `tick(nowMs)`.

#### Scenario: Freeze animation frames under reduced motion
- **WHEN** `setReducedMotion(true)` is active and `tick()` is called repeatedly
- **THEN** `frameIndex` remains `0`
