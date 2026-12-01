import type { PixelPalSnapshot } from '@reqbit/contracts';
import type { SpriteResolver } from '../types.js';
import { PixelPalSprite } from './PixelPalSprite.js';

interface PixelPalOverlayProps {
  readonly pixelPal: PixelPalSnapshot;
  readonly resolveSprite: SpriteResolver;
  readonly onDismissToast: (id: string) => void;
}

const TONE_CLASSES: Readonly<Record<string, string>> = {
  success: 'border-[#22c55e] text-[#22c55e]',
  warn: 'border-[#f59e0b] text-[#f59e0b]',
  error: 'border-[#ef4444] text-[#ef4444]',
  info: 'border-[#38bdf8] text-[#38bdf8]',
};

export function PixelPalOverlay({
  pixelPal,
  resolveSprite,
  onDismissToast,
}: PixelPalOverlayProps) {
  const frame = resolveSprite(pixelPal.palId, pixelPal.mood, pixelPal.frameIndex);

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2 pointer-events-none"
      aria-live="polite"
    >
      {pixelPal.toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-center gap-3 px-3 py-2 border bg-[var(--rb-surface)] rounded-[2px] text-xs font-mono-code ${
            TONE_CLASSES[toast.tone] ?? 'border-[var(--rb-border)]'
          }`}
        >
          <span className="text-[var(--rb-ink)]">{toast.message}</span>
          <button
            type="button"
            onClick={() => onDismissToast(toast.id)}
            className="font-pixel text-[10px] text-[var(--rb-muted)] hover:text-[var(--rb-ink)]"
            aria-label="Dismiss notification"
          >
            [X]
          </button>
        </div>
      ))}

      <div
        className="pointer-events-auto flex items-center gap-2 px-2.5 py-1.5 border border-[var(--rb-border)] bg-[var(--rb-surface)] rounded-[2px]"
        title={`Pixel Pal (${pixelPal.palId}): ${pixelPal.mood}`}
      >
        <PixelPalSprite frame={frame} sizePx={24} />
        <span className="font-pixel text-[10px] uppercase text-[var(--rb-muted)]">
          {pixelPal.mood}
        </span>
      </div>
    </div>
  );
}
