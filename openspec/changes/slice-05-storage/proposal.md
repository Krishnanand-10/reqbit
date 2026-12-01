# Proposal: Slice 05 — `storage`

## Summary
Implement `@reqbit/storage` as a local-first `StoragePort` persisting collections, saved requests, request history, and `.env` profiles in IndexedDB/LocalStorage with JSON workspace export/import.

## Scope
- `packages/storage` package setup (`@reqbit/contracts` only)
- IndexedDB + LocalStorage persistence adapter + in-memory adapter for tests
- Full `StoragePort` implementation + `WorkspaceExportPayload` validation
- Vitest unit tests
