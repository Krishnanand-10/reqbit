# Spec: `storage`

## ADDED Requirements

### Requirement: Local-First Workspace Persistence
The storage module MUST persist collections, saved requests, `.env` profiles, active environment ID, and request history locally using IndexedDB with LocalStorage fallback.

#### Scenario: Save and reload collection, request, and env profile
- **WHEN** `saveCollection`, `saveRequest`, and `saveEnvProfile` are called
- **THEN** a fresh `createStorage` instance backed by the same adapter loads the persisted state via `loadWorkspace()`

### Requirement: JSON Workspace Export & Import
The storage module MUST export the workspace with `schemaVersion: 1` and validate imported payloads before overwriting persisted state.

#### Scenario: Reject invalid schema version on import
- **WHEN** `importWorkspace` is called with an unsupported `schemaVersion`
- **THEN** it rejects with an error and leaves existing workspace data intact
