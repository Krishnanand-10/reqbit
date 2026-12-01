# `reqbit` Atomic Slice Roadmap

Each slice is small, independently testable, mapped to an OpenSpec change under `openspec/changes/<slice-id>/`, and verified with `make verify` before moving to the next slice.

---

## Slice Order

| # | OpenSpec Change ID | Package(s) | Summary & Deliverables |
|---|---|---|---|
| **01** | `slice-01-env-resolver` | `@reqbit/env-resolver` | Pure `{{var}}` token extraction, unresolved-variable detection, and recursive interpolation for URLs, query params, headers, and request bodies. Full Vitest suite. |
| **02** | `slice-02-curl-codec` | `@reqbit/curl-codec` | Pure bidirectional cURL parser (`curl` command -> `RequestDraft`, handling `-X`, `-H`, `-d`/`--data`/`--data-raw`, `-G`, query params, quotes/escapes) and generator (`RequestDraft` -> clean `curl` command). Full Vitest suite. |
| **03** | `slice-03-http-runner` | `@reqbit/http-runner` | `fetch`-based `HttpRunnerPort` adapter with `AbortController` cancellation, `performance.now()` latency telemetry, response byte-size calculation, header normalization, and domain event emission (`in-flight`, `2xx`, `4xx`, `5xx`, `network-error`). Vitest suite with mocked `fetch`. |
| **04** | `slice-04-diff-engine` | `@reqbit/diff-engine` | Pure JSON structural + line-by-line text diffing engine comparing two `ResponseSnapshot` objects (status, latency delta, headers diff, formatted JSON/text body diff). Full Vitest suite. |
| **05** | `slice-05-storage` | `@reqbit/storage` | Local-first `StoragePort` persisting collections, saved requests, request history, and `.env` environments in IndexedDB (with LocalStorage fallback / in-memory adapter for tests) plus full JSON workspace export/import validation. Vitest suite. |
| **06** | `slice-06-pixel-pal` | `@reqbit/pixel-pal` | Framework-agnostic pixel creature state machine (`idle`/`nap`, `sprint`, `celebrate`, `sweat`, `panic`, toast queue) driven by `DomainEvent`s, plus pure sprite frame data & `prefers-reduced-motion` support. Full Vitest suite. |
| **07** | `slice-07-web-bedrock` | `@reqbit/web` | Thin React + Tailwind UI shell with retro-modern indie toybox aesthetic: Dual themes (Dark Terminal `#09090b` & Paper Light `#f6f5f0`), typography (`Inter`/`JetBrains Mono`/`Silkscreen`), Bayer-dithered empty states, CRT scanline toggle, and `src/bootstrap.ts` composition root wiring all `@reqbit/*` modules. |
| **08** | `slice-08-workbench-ui` | `@reqbit/web` | Complete interactive Workbench UI: sidebar collections & history, `.env` manager, Request Builder (methods, `{{env}}` URL bar, params/headers/body tabs), Response Viewer (status, timing sparkline, headers, formatted JSON/raw), cURL 1-click import/export modal, side-by-side Response Diff view, and living Pixel Pal overlay + toasts. |

---

## Per-Slice Execution Checklist

1. Create OpenSpec change (`proposal.md`, `specs/`, `design.md`, `tasks.md`) in `openspec/changes/<slice-id>/`.
2. Implement the module / UI slice strictly against `@reqbit/contracts`.
3. Write comprehensive unit tests (Vitest) covering happy paths, edge cases, and contract invariants.
4. Run `make verify` (typecheck + lint/boundary check + unit tests + build) and confirm 100% pass.
5. Report results before proceeding to the next slice.
