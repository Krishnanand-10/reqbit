# Design: `web-bedrock`

- `apps/web/package.json` depends on `@reqbit/contracts` and the 6 concrete `@reqbit/*` workspace packages, while ESLint restricts all `apps/web/src/**` files except `src/bootstrap.ts` to `@reqbit/contracts` only.
- `bootstrap.ts` implements `WorkbenchAppController` (extending `WorkbenchController` with collection/request/env/export/import methods) so Slice 08 UI components remain 100% decoupled.
