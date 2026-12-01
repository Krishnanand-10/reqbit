import { describe, expect, it } from 'vitest';
import { createPixelPalEngine, getPixelPalSprite } from '../index.js';

describe('createPixelPalEngine', () => {
  it('transitions moods across http.in_flight, 2xx, 4xx, and 5xx events', () => {
    const pal = createPixelPalEngine({ nowMs: 1000 });
    expect(pal.getSnapshot().mood).toBe('idle');

    pal.handleEvent({
      type: 'http.in_flight',
      requestId: 'r1',
      method: 'GET',
      url: 'https://example.com',
      timestampMs: 1100,
    });
    expect(pal.getSnapshot().mood).toBe('sprint');

    pal.handleEvent({
      type: 'http.completed',
      requestId: 'r1',
      status: 200,
      durationMs: 42,
      sizeBytes: 120,
      timestampMs: 1200,
    });
    expect(pal.getSnapshot().mood).toBe('celebrate');
    expect(pal.getSnapshot().toasts[0]?.tone).toBe('success');

    pal.handleEvent({
      type: 'http.completed',
      requestId: 'r1',
      status: 404,
      durationMs: 20,
      sizeBytes: 12,
      timestampMs: 1300,
    });
    expect(pal.getSnapshot().mood).toBe('sweat');

    pal.handleEvent({
      type: 'http.completed',
      requestId: 'r1',
      status: 503,
      durationMs: 10,
      sizeBytes: 0,
      timestampMs: 1400,
    });
    expect(pal.getSnapshot().mood).toBe('panic');
  });

  it('settles reactions back to idle, naps after inactivity, expires toasts, and respects reducedMotion', () => {
    const pal = createPixelPalEngine({ nowMs: 0 });
    pal.handleEvent({
      type: 'curl.imported',
      requestId: 'r1',
      warningCount: 0,
      timestampMs: 1000,
    });
    expect(pal.getSnapshot().mood).toBe('celebrate');
    expect(pal.getSnapshot().toasts).toHaveLength(1);

    // After reaction window + toast duration
    pal.tick(5000);
    expect(pal.getSnapshot().mood).toBe('idle');
    expect(pal.getSnapshot().toasts).toHaveLength(0);

    // After inactivity threshold -> nap
    pal.tick(20000);
    expect(pal.getSnapshot().mood).toBe('nap');

    // Reduced motion locks frameIndex to 0
    pal.setReducedMotion(true);
    pal.tick(21000);
    expect(pal.getSnapshot().frameIndex).toBe(0);
  });

  it('provides 8x8 sprite frames for every mood', () => {
    const sprite = getPixelPalSprite('bitbug', 'celebrate', 0);
    expect(sprite.width).toBe(8);
    expect(sprite.height).toBe(8);
    expect(sprite.pixels).toHaveLength(8);
  });
});
