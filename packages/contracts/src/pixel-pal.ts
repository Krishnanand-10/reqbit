import type { DomainEvent } from './events.js';

export type PixelPalId = 'bitbug' | 'pip' | 'boing';

export type PixelPalMood =
  | 'idle'
  | 'nap'
  | 'sprint'
  | 'celebrate'
  | 'sweat'
  | 'panic';

export type PixelPalAnchor = 'topbar' | 'url-bar' | 'response-pane' | 'status-badge';

export interface PixelPalToast {
  readonly id: string;
  readonly message: string;
  readonly tone: 'info' | 'success' | 'warn' | 'error';
  readonly createdAtMs: number;
  readonly durationMs: number;
}

export interface PixelPalSpriteFrame {
  readonly width: number;
  readonly height: number;
  readonly palette: Readonly<Record<string, string>>;
  readonly pixels: readonly string[];
}

export interface PixelPalSnapshot {
  readonly palId: PixelPalId;
  readonly mood: PixelPalMood;
  readonly anchor: PixelPalAnchor;
  readonly frameIndex: number;
  readonly reducedMotion: boolean;
  readonly toasts: readonly PixelPalToast[];
}

export interface PixelPalPort {
  getSnapshot(): PixelPalSnapshot;
  handleEvent(event: DomainEvent): PixelPalSnapshot;
  tick(nowMs: number): PixelPalSnapshot;
  setReducedMotion(enabled: boolean): PixelPalSnapshot;
  dismissToast(toastId: string): PixelPalSnapshot;
  subscribe(listener: (snapshot: PixelPalSnapshot) => void): () => void;
}
