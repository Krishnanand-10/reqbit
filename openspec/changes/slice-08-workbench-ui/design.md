# Design: `workbench-ui`

- `apps/web/src/types.ts` defines `WorkbenchAppController` and `SpriteResolver` using only `@reqbit/contracts` types.
- `apps/web/src/bootstrap.ts` exports `resolvePixelPalSprite` alongside `createWorkbenchController` so `PixelPalSprite.tsx` renders 8x8 frames without importing `@reqbit/pixel-pal`.
- `KeyValueEditor.tsx` is shared across Query Params, Headers, and Form Body to avoid duplicated table logic.
