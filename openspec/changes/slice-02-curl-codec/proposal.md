# Proposal: Slice 02 — `curl-codec`

## Summary
Implement `@reqbit/curl-codec` as a pure TypeScript module implementing `CurlCodecPort` from `@reqbit/contracts` for bidirectional cURL parsing and generation.

## Scope
- `packages/curl-codec` package setup (`ES2022`-only, `@reqbit/contracts` only)
- Shell tokenizer + cURL parser (`parse`)
- POSIX-safe cURL formatter (`format`)
- Vitest unit test suite covering roundtrips, quoting, headers, query params, and bodies
