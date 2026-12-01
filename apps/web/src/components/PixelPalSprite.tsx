import type { PixelPalSpriteFrame } from '@reqbit/contracts';

interface PixelPalSpriteProps {
  readonly frame: PixelPalSpriteFrame;
  readonly sizePx?: number;
  readonly className?: string;
}

export function PixelPalSprite({ frame, sizePx = 28, className = '' }: PixelPalSpriteProps) {
  return (
    <svg
      width={sizePx}
      height={sizePx}
      viewBox={`0 0 ${frame.width} ${frame.height}`}
      className={`pixelated shrink-0 ${className}`}
      aria-hidden="true"
    >
      {frame.pixels.map((row, y) =>
        Array.from(row).map((cell, x) => {
          const fill = frame.palette[cell];
          if (!fill) return null;
          return <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />;
        }),
      )}
    </svg>
  );
}
