# Design: `env-resolver`

- Single regex `/\{\{\s*([^{}\s]+)\s*\}\}/g` for deterministic token matching.
- Build a `Map<string, string>` from `profile.variables` filtering `v.enabled === true` (later enabled entries override earlier ones).
- Helper `resolveTextWithTracking(text, varMap, location, issues, substituted)` avoids duplicating logic across `url`, `queryParams`, `headers`, and `body`.
- Zero DOM, Canvas, React, or cross-module imports.
