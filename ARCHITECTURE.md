# `reqbit` Architecture

> **Fast, local-first, zero-login API & Request Workbench in the browser**
> Contract-Driven Modular Architecture + Retro-Modern Indie Toybox UI

---

## 1. Core Architectural Principles

1. **Zero-Runtime Contracts (`packages/contracts`)**:
   - Contains **only** pure TypeScript `interface` and `type` definitions: domain models, inbound command/input types, outbound immutable snapshot types, and typed domain events.
   - Contains **zero** runtime code, classes, functions, enums with runtime emission, or external dependencies.
2. **Strict Module Isolation**:
   - Every feature package under `packages/*` depends **only** on `@reqbit/contracts` (and its own internal files).
   - Feature packages **never** import each other directly and **never** use tight RPC/callback chains across module boundaries.
   - Pure logic modules (`env-resolver`, `curl-codec`, `diff-engine`) have **zero** DOM, Canvas, React, or browser-API dependencies.
3. **Contract-Only Communication**:
   - Modules accept **inbound commands / inputs** defined in `@reqbit/contracts`.
   - Modules emit **outbound immutable state snapshots** and **typed domain events** defined in `@reqbit/contracts`.
4. **Single Composition Root (`apps/web/src/bootstrap.ts`)**:
   - `apps/web/src/bootstrap.ts` is the **only** file permitted to import concrete module implementations (`@reqbit/env-resolver`, `@reqbit/curl-codec`, `@reqbit/http-runner`, `@reqbit/diff-engine`, `@reqbit/storage`, `@reqbit/pixel-pal`).
   - All React components, hooks, and UI views under `apps/web/src/**` depend **only** on `@reqbit/contracts` (plus React/UI primitives).
5. **Automated Boundary Enforcement**:
   - `tsconfig.json` (per-package `lib` & workspace dependencies) + ESLint (`no-restricted-imports`) enforce these boundaries at compile/lint time.
   - Any cross-module import or contract violation fails `make verify`.

---

## 2. Workspace Topology

```
reqbit/
├── openspec/                    # Spec-Driven Development specs & active changes
├── packages/
│   ├── contracts/               # Pure TS types, commands, snapshots, domain events
│   ├── env-resolver/            # Pure TS: {{var}} extraction & substitution
│   ├── curl-codec/              # Pure TS: bidirectional cURL parser & generator
│   ├── http-runner/             # Fetch adapter + high-precision performance.now() telemetry
│   ├── diff-engine/             # Pure TS: JSON & text response diffing
│   ├── storage/                 # Local-first IndexedDB/LocalStorage persistence + JSON export/import
│   └── pixel-pal/               # Framework-agnostic pixel sprite state machine & renderer
├── apps/
│   └── web/                     # Thin React + Tailwind UI shell
│       └── src/
│           └── bootstrap.ts     # ONLY composition root wiring concrete modules
├── prompts/
│   └── README.md                # Ordered Atomic Slice Roadmap (mapped to OpenSpec changes)
├── ARCHITECTURE.md
└── Makefile                     # `make verify` runs typecheck, lint/boundaries, tests, build
```

---

## 3. Data Flow & Event Loop

```
[ User Action in React UI ]
          │
          ▼  (dispatches WorkbenchCommand via @reqbit/contracts)
[ apps/web/src/bootstrap.ts (Composition Root) ]
   ├──► EnvResolverPort.resolveRequest(...)       ──► resolved RequestDraft
   ├──► HttpRunnerPort.execute(...)               ──► ResponseSnapshot + Telemetry
   │        └──► emits HttpLifecycleEvent (in-flight / success 2xx / client-err 4xx / server-err 5xx)
   ├──► CurlCodecPort.parse(...) / .format(...)   ──► RequestDraft / cURL string
   ├──► DiffEnginePort.diff(left, right)          ──► ResponseDiffSnapshot
   ├──► StoragePort.save*() / .exportWorkspace()  ──► WorkspaceSnapshot
   └──► PixelPalPort.handleEvent(DomainEvent)     ──► PixelPalSnapshot (mood, posture, toast)
          │
          ▼  (pushes immutable WorkbenchSnapshot to UI)
[ Thin React UI Shell ]
```

---

## 4. Module Responsibilities & Constraints

| Package | Responsibility | Allowed Imports | Runtime Environment |
|---|---|---|---|
| `@reqbit/contracts` | Interfaces, DTOs, snapshots, domain events | None | Zero runtime |
| `@reqbit/env-resolver` | Parse `{{var}}` tokens, resolve against active env | `@reqbit/contracts` | Pure ES2022 (No DOM/React) |
| `@reqbit/curl-codec` | Parse `curl` CLI strings into `RequestDraft`; format `RequestDraft` to `curl` | `@reqbit/contracts` | Pure ES2022 (No DOM/React) |
| `@reqbit/http-runner` | Execute `fetch` with abort support, `performance.now()` timing, byte size | `@reqbit/contracts` | Browser/Fetch |
| `@reqbit/diff-engine` | Line/JSON structural diffing of two `ResponseSnapshot` objects | `@reqbit/contracts` | Pure ES2022 (No DOM/React) |
| `@reqbit/storage` | Persist collections, requests, history, `.env` vars in IndexedDB/LocalStorage + JSON export/import | `@reqbit/contracts` | Browser Storage |
| `@reqbit/pixel-pal` | Framework-agnostic sprite state machine (idle/nap, sprint, 2xx celebrate, 4xx sweat, 5xx panic) & pixel renderer | `@reqbit/contracts` | Framework-agnostic |
| `@reqbit/web` | React + Tailwind UI shell (`bootstrap.ts` wires modules; components see only `@reqbit/contracts`) | `bootstrap.ts`: all `@reqbit/*`; UI: `@reqbit/contracts` only | Browser DOM / React |

---

## 5. UI & Aesthetic Specification (Piixpal-Inspired)

- **Design Language**: Retro-modern indie toybox (`https://piixpal.dvkk.dev/`).
- **Layout & Surfaces**: Modular shadcn/Vercel-inspired grid with sharp `1px solid` borders, `0–4px` border radius, zero blurry SaaS drop-shadows.
- **Dual Signature Themes**:
  - **Dark Terminal**: `#09090b` background, `#111114` cards, `#27272a` borders.
  - **Paper Light**: `#f6f5f0` background, `#ffffff` cards, `#18181b` ink.
- **Typography**:
  - Sans (`Inter` / `Geist`) for UI labels.
  - Monospace (`JetBrains Mono` / `Geist Mono`) for URLs, headers, bodies, and JSON.
  - Pixel/Bitmap (`Silkscreen` / `Pixelify Sans`) for headings, status badges, and pills.
- **Retro Visuals & Shaders**:
  - Subtle dot-matrix / Bayer-dithered textures on empty states and latency sparklines.
  - Optional CRT scanline overlay toggle in the top bar.
  - High-contrast 8-bit color pops (pixel green, amber, red, electric blue) for HTTP methods and status codes.
- **Living Element-Aware Pixel UI**:
  - Custom pixel-art creatures (`image-rendering: pixelated`) that perch on UI borders, nap when idle, sprint while a request is in-flight, celebrate on `2xx`, sweat on `4xx`, panic on `5xx`, and deliver pixel-art toast notifications.
  - Non-blocking overlay (`pointer-events: none` except on active creature pixels) and full `prefers-reduced-motion` support.
