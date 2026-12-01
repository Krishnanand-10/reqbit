# Design: `http-runner`

- Dependency injection (`fetchFn = globalThis.fetch`, `nowFn = () => performance.now()`, `eventBus`) keeps tests deterministic without global monkey-patching.
- Uses `DOM` lib in `tsconfig.json` for `fetch`/`AbortController`/`Headers`/`RequestInit` while prohibiting React and cross-module imports.
- Automatically omits request body for `GET` requests.
