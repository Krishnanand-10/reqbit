import type {
  DomainEvent,
  PixelPalAnchor,
  PixelPalId,
  PixelPalMood,
  PixelPalPort,
  PixelPalSnapshot,
  PixelPalToast,
} from '@reqbit/contracts';

const REACTION_DURATION_MS = 2400;
const NAP_IDLE_THRESHOLD_MS = 15000;
const DEFAULT_TOAST_DURATION_MS = 3200;
const MAX_TOASTS = 3;

export interface PixelPalOptions {
  readonly palId?: PixelPalId;
  readonly reducedMotion?: boolean;
  readonly nowMs?: number;
}

/**
 * Creates a framework-agnostic PixelPalPort state machine driven by DomainEvents.
 */
export function createPixelPalEngine(options: PixelPalOptions = {}): PixelPalPort {
  const startMs = options.nowMs ?? Date.now();
  let lastActivityMs = startMs;
  let reactionUntilMs: number | null = null;
  let toastSeq = 0;

  let state: PixelPalSnapshot = {
    palId: options.palId ?? 'bitbug',
    mood: 'idle',
    anchor: 'topbar',
    frameIndex: 0,
    reducedMotion: options.reducedMotion ?? false,
    toasts: [],
  };

  const listeners = new Set<(snapshot: PixelPalSnapshot) => void>();

  function notify(): void {
    for (const listener of listeners) {
      listener(state);
    }
  }

  function pushToast(
    message: string,
    tone: PixelPalToast['tone'],
    timestampMs: number,
  ): readonly PixelPalToast[] {
    toastSeq += 1;
    const nextToast: PixelPalToast = {
      id: `toast-${toastSeq}`,
      message,
      tone,
      createdAtMs: timestampMs,
      durationMs: DEFAULT_TOAST_DURATION_MS,
    };
    return [nextToast, ...state.toasts].slice(0, MAX_TOASTS);
  }

  function setMood(
    mood: PixelPalMood,
    anchor: PixelPalAnchor,
    timestampMs: number,
    isReaction: boolean,
    toasts: readonly PixelPalToast[] = state.toasts,
  ): PixelPalSnapshot {
    lastActivityMs = timestampMs;
    reactionUntilMs = isReaction ? timestampMs + REACTION_DURATION_MS : null;
    state = {
      ...state,
      mood,
      anchor,
      toasts,
    };
    notify();
    return state;
  }

  return {
    getSnapshot(): PixelPalSnapshot {
      return state;
    },

    handleEvent(event: DomainEvent): PixelPalSnapshot {
      switch (event.type) {
        case 'http.in_flight':
          return setMood('sprint', 'url-bar', event.timestampMs, false);

        case 'http.completed': {
          if (event.status >= 200 && event.status < 300) {
            return setMood(
              'celebrate',
              'status-badge',
              event.timestampMs,
              true,
              pushToast(`${event.status} OK · ${event.durationMs}ms`, 'success', event.timestampMs),
            );
          }
          if (event.status >= 400 && event.status < 500) {
            return setMood(
              'sweat',
              'status-badge',
              event.timestampMs,
              true,
              pushToast(`${event.status} Client Error`, 'warn', event.timestampMs),
            );
          }
          if (event.status >= 500) {
            return setMood(
              'panic',
              'status-badge',
              event.timestampMs,
              true,
              pushToast(`${event.status} Server Error`, 'error', event.timestampMs),
            );
          }
          return setMood('idle', 'response-pane', event.timestampMs, false);
        }

        case 'http.failed':
          return setMood(
            'panic',
            'status-badge',
            event.timestampMs,
            true,
            pushToast(
              event.aborted ? 'Request cancelled' : `Network error: ${event.message}`,
              event.aborted ? 'warn' : 'error',
              event.timestampMs,
            ),
          );

        case 'curl.imported':
          return setMood(
            'celebrate',
            'url-bar',
            event.timestampMs,
            true,
            pushToast(
              event.warningCount > 0
                ? `cURL imported (${event.warningCount} warning)`
                : 'cURL imported',
              event.warningCount > 0 ? 'warn' : 'info',
              event.timestampMs,
            ),
          );

        case 'curl.exported':
          return setMood(
            'celebrate',
            'topbar',
            event.timestampMs,
            true,
            pushToast('cURL copied to clipboard', 'info', event.timestampMs),
          );

        case 'workspace.saved':
          if (event.entity === 'import' || event.entity === 'request' || event.entity === 'collection') {
            state = {
              ...state,
              toasts: pushToast(`Saved ${event.entity}`, 'info', event.timestampMs),
            };
            notify();
          }
          return state;

        case 'diff.computed':
          return setMood('idle', 'response-pane', event.timestampMs, false);

        case 'ui.theme_changed':
          lastActivityMs = event.timestampMs;
          return state;
      }
    },

    tick(nowMs: number): PixelPalSnapshot {
      const activeToasts = state.toasts.filter((t) => t.createdAtMs + t.durationMs > nowMs);
      let nextMood = state.mood;
      let nextAnchor = state.anchor;

      if (reactionUntilMs !== null && nowMs >= reactionUntilMs) {
        reactionUntilMs = null;
        nextMood = 'idle';
        nextAnchor = 'topbar';
      } else if (nextMood === 'idle' && nowMs - lastActivityMs >= NAP_IDLE_THRESHOLD_MS) {
        nextMood = 'nap';
        nextAnchor = 'topbar';
      }

      const nextFrameIndex = state.reducedMotion ? 0 : (state.frameIndex + 1) % 2;

      if (
        activeToasts.length !== state.toasts.length ||
        nextMood !== state.mood ||
        nextAnchor !== state.anchor ||
        nextFrameIndex !== state.frameIndex
      ) {
        state = {
          ...state,
          mood: nextMood,
          anchor: nextAnchor,
          frameIndex: nextFrameIndex,
          toasts: activeToasts,
        };
        notify();
      }
      return state;
    },

    setReducedMotion(enabled: boolean): PixelPalSnapshot {
      if (state.reducedMotion === enabled) return state;
      state = {
        ...state,
        reducedMotion: enabled,
        frameIndex: enabled ? 0 : state.frameIndex,
      };
      notify();
      return state;
    },

    dismissToast(toastId: string): PixelPalSnapshot {
      const filtered = state.toasts.filter((t) => t.id !== toastId);
      if (filtered.length === state.toasts.length) return state;
      state = {
        ...state,
        toasts: filtered,
      };
      notify();
      return state;
    },

    subscribe(listener: (snapshot: PixelPalSnapshot) => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
