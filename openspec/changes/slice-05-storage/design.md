# Design: `storage`

- `PersistenceAdapter` interface (`readRaw` / `writeRaw`) decouples serialization/state logic from IndexedDB/LocalStorage APIs.
- Upsert helper `upsertById` avoids duplicate CRUD logic for collections, saved requests, and env profiles.
- History is capped at 100 entries (newest first) to keep local storage snappy.
