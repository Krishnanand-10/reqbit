# Proposal: Slice 04 — `diff-engine`

## Summary
Implement `@reqbit/diff-engine` as a pure TypeScript module implementing `DiffEnginePort` from `@reqbit/contracts` for comparing two `ResponseSnapshot` objects.

## Scope
- `packages/diff-engine` package setup (`ES2022`-only, `@reqbit/contracts` only)
- Case-insensitive header diffing
- Canonical JSON structural formatting + LCS line diffing
- Vitest unit tests
