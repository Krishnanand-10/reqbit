# Proposal: Slice 01 — `env-resolver`

## Summary
Implement `@reqbit/env-resolver` as a pure TypeScript module implementing `EnvResolverPort` from `@reqbit/contracts` for `{{var}}` token extraction, string interpolation, and immutable `RequestDraft` resolution.

## Scope
- `packages/env-resolver` package setup (`ES2022`-only, `@reqbit/contracts` dependency only)
- `extractTokens`, `resolveString`, and `resolveRequest` implementations
- Comprehensive Vitest unit test suite
