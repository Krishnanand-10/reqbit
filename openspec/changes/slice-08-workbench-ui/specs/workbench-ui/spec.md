# Spec: `workbench-ui`

## ADDED Requirements

### Requirement: Complete Workbench UI Decoupled via Contracts
All React UI components under `apps/web/src/components/` MUST import only `@reqbit/contracts` (plus React and local UI types) and render Request Builder, Response Viewer, cURL Modal, Diff View, Env Manager, and Pixel Pal Overlay.

#### Scenario: Render and interact with Workbench UI
- **WHEN** `App` mounts with a `WorkbenchAppController`
- **THEN** users can edit requests, send/cancel requests, import/export cURL, manage `.env` profiles, diff two history responses, and toggle Dark Terminal / Paper Light themes and CRT scanlines
