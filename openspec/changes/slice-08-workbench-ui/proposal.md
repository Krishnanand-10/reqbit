# Proposal: Slice 08 — `workbench-ui`

## Summary
Build the full interactive `reqbit` API & Request Workbench UI in `apps/web` with the retro-modern indie toybox aesthetic, strictly importing only `@reqbit/contracts` in UI components.

## Scope
- TopBar (tabs, env switcher, cURL import/export, workspace JSON backup, CRT & theme toggles)
- Sidebar (collections, saved requests, history with quick diff selection)
- RequestBuilder (methods, `{{env}}` URL bar with unresolved warnings, params/headers/body editor)
- ResponseViewer (status badge, Bayer-dithered latency sparkline, formatted JSON/raw body, headers)
- DiffView (side-by-side response diffing)
- EnvManager (`.env` profiles and variable editor)
- PixelPalOverlay (living 8x8 pixel creature & non-blocking pixel-art toasts)
