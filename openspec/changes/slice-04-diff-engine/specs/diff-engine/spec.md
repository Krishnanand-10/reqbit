# Spec: `diff-engine`

## ADDED Requirements

### Requirement: Structured JSON & Line Body Diffing
The diff engine MUST canonicalize valid JSON bodies (sorted object keys, 2-space indent) before computing an LCS line diff, and fall back to raw line diffing for non-JSON bodies.

#### Scenario: Diff two JSON responses with reordered keys
- **WHEN** `diff(left, right)` is called where `left` has `{"b":2,"a":1}` and `right` has `{"a":1,"b":3}`
- **THEN** `isJsonStructured` is `true`, `"a": 1` is `unchanged`, and `"b"` shows `removed` `2` and `added` `3`

### Requirement: Header & Telemetry Summary Diffing
The diff engine MUST compare response headers case-insensitively and report status, duration delta, size delta, and line counts in `summary`.

#### Scenario: Detect added, removed, and modified headers
- **WHEN** `diff(left, right)` compares responses with differing headers and latencies
- **THEN** `headerDiffs` classifies each header as `unchanged`, `added`, `removed`, or `modified` and `summary` reflects exact deltas
