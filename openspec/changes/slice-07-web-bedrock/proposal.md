# Proposal: Slice 07 — `web-bedrock`

## Summary
Create `apps/web` with Vite, React, Tailwind CSS, the retro-modern indie toybox design system (Dark Terminal & Paper Light themes, Inter/JetBrains Mono/Silkscreen typography, Bayer-dithered textures, CRT scanline toggle), and the `src/bootstrap.ts` composition root.

## Scope
- `apps/web` Vite + React + Tailwind setup
- `src/styles/theme.css` with dual themes, 1px sharp borders, 0-4px corners, Bayer dots, CRT scanlines
- `src/bootstrap.ts` wiring all `@reqbit/*` modules into `WorkbenchController`
- Vitest test verifying composition root integration
