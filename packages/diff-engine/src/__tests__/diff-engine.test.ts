import { describe, expect, it } from 'vitest';
import type { ResponseSnapshot } from '@reqbit/contracts';
import { createDiffEngine } from '../index.js';

const engine = createDiffEngine();

function makeResponse(
  id: string,
  status: number,
  bodyText: string,
  headers: Array<[string, string]> = [],
  durationMs = 50,
  sizeBytes = bodyText.length,
): ResponseSnapshot {
  return {
    id,
    requestId: 'req-1',
    status,
    statusText: String(status),
    ok: status >= 200 && status < 300,
    url: 'https://api.example.com',
    headers: headers.map(([key, value], idx) => ({
      id: `h-${idx}`,
      key,
      value,
      enabled: true,
    })),
    bodyText,
    contentType: 'application/json',
    telemetry: {
      durationMs,
      sizeBytes,
      startedAtIso: '2026-01-01T00:00:00.000Z',
      completedAtIso: '2026-01-01T00:00:00.050Z',
    },
  };
}

describe('createDiffEngine', () => {
  it('canonicalizes JSON keys and diffs structured JSON bodies', () => {
    const left = makeResponse('r1', 200, '{"b":2,"a":1}', [['Content-Type', 'application/json']], 40, 13);
    const right = makeResponse('r2', 200, '{"a":1,"b":3}', [['content-type', 'application/json'], ['X-New', '1']], 65, 13);

    const result = engine.diff(left, right);
    expect(result.isJsonStructured).toBe(true);
    expect(result.summary.durationDeltaMs).toBe(25);
    expect(result.summary.addedLines).toBe(1);
    expect(result.summary.removedLines).toBe(1);
    expect(result.headerDiffs).toEqual([
      { key: 'content-type', kind: 'unchanged', leftValue: 'application/json', rightValue: 'application/json' },
      { key: 'x-new', kind: 'added', leftValue: null, rightValue: '1' },
    ]);
  });

  it('falls back to raw line diffing for non-JSON text', () => {
    const left = makeResponse('r1', 200, 'line1\nline2');
    const right = makeResponse('r2', 404, 'line1\nline3');

    const result = engine.diff(left, right);
    expect(result.isJsonStructured).toBe(false);
    expect(result.summary.statusLeft).toBe(200);
    expect(result.summary.statusRight).toBe(404);
    expect(result.bodyLines.map((l) => [l.kind, l.content])).toEqual([
      ['unchanged', 'line1'],
      ['removed', 'line2'],
      ['added', 'line3'],
    ]);
  });
});
