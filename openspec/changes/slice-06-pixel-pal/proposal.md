# Proposal: Slice 06 — `pixel-pal`

## Summary
Implement `@reqbit/pixel-pal` as a framework-agnostic pixel creature state machine and sprite frame provider implementing `PixelPalPort` from `@reqbit/contracts`.

## Scope
- `packages/pixel-pal` package setup (`ES2022`-only, `@reqbit/contracts` only)
- `createPixelPalEngine` state machine reacting to `DomainEvent`s (`idle`, `nap`, `sprint`, `celebrate`, `sweat`, `panic`)
- Toast queue lifecycle, `prefers-reduced-motion` support, and 8-bit sprite frame matrices
- Vitest unit tests
