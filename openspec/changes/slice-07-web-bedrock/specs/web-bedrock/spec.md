# Spec: `web-bedrock`

## ADDED Requirements

### Requirement: Single Composition Root
`apps/web/src/bootstrap.ts` MUST be the only file in `apps/web` importing concrete `@reqbit/*` packages, exposing a `WorkbenchController` conforming to `@reqbit/contracts`.

#### Scenario: Bootstrap wires modules and handles cURL import + theme toggle
- **WHEN** `createWorkbenchController()` is initialized and `importCurl` or `setTheme` is called
- **THEN** `getSnapshot()` updates `draft`, `theme`, and `pixelPal` state via domain events

### Requirement: Retro-Modern Indie Toybox Design System
The web shell MUST provide Dark Terminal (`#09090b`) and Paper Light (`#f6f5f0`) themes, `Inter` + `JetBrains Mono` + `Silkscreen` typography, Bayer-dithered empty-state patterns, and an optional CRT scanline overlay.

#### Scenario: Toggle theme and CRT scanlines
- **WHEN** the user toggles theme or CRT scanlines
- **THEN** the root document updates `data-theme` and CRT overlay visibility without page reload
