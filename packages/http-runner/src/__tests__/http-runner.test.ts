import { describe, expect, it, vi } from 'vitest';
import type { DomainEvent, DomainEventBus, RequestDraft } from '@reqbit/contracts';
import { createHttpRunner } from '../index.js';

function createMockEventBus(): { bus: DomainEventBus; events: DomainEvent[] } {
  const events: DomainEvent[] = [];
  return {
    events,
    bus: {
      emit(event) {
        events.push(event);
      },
      subscribe() {
        return () => {};
      },
    },
  };
}

describe('createHttpRunner', () => {
  it('executes a GET request with query params, measures duration/bytes, and emits events', async () => {
    const { bus, events } = createMockEventBus();
    let perfTick = 100;

    const mockFetch = vi.fn(async () => {
      perfTick = 142.55;
      return new Response('{"ok":true}', {
        status: 200,
        statusText: 'OK',
        headers: { 'content-type': 'application/json' },
      });
    });

    const runner = createHttpRunner({
      fetchFn: mockFetch,
      nowFn: () => perfTick,
      dateNowFn: () => 1700000000000,
      eventBus: bus,
    });

    const draft: RequestDraft = {
      id: 'req-1',
      name: 'Ping',
      method: 'GET',
      url: 'https://api.example.com/ping',
      queryParams: [{ id: 'q1', key: 'v', value: '1', enabled: true }],
      headers: [{ id: 'h1', key: 'X-Test', value: 'yes', enabled: true }],
      body: { mode: 'none', raw: '', form: [] },
    };

    const res = await runner.execute(draft);

    expect(mockFetch).toHaveBeenCalledWith(
      'https://api.example.com/ping?v=1',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(res.status).toBe(200);
    expect(res.ok).toBe(true);
    expect(res.telemetry.durationMs).toBe(42.55);
    expect(res.telemetry.sizeBytes).toBe(11);
    expect(res.contentType).toBe('application/json');
    expect(events.map((e) => e.type)).toEqual(['http.in_flight', 'http.completed']);
  });

  it('auto-adds Content-Type for JSON POST bodies and emits http.failed on network error', async () => {
    const { bus, events } = createMockEventBus();
    const mockFetch = vi.fn(async () => {
      throw new Error('Network down');
    });

    const runner = createHttpRunner({
      fetchFn: mockFetch,
      eventBus: bus,
    });

    const draft: RequestDraft = {
      id: 'req-2',
      name: 'Post',
      method: 'POST',
      url: 'https://api.example.com/items',
      queryParams: [],
      headers: [],
      body: { mode: 'json', raw: '{"a":1}', form: [] },
    };

    await expect(runner.execute(draft)).rejects.toThrow('Network down');
    expect(mockFetch).toHaveBeenCalledWith(
      'https://api.example.com/items',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{"a":1}',
      }),
    );
    expect(events.map((e) => e.type)).toEqual(['http.in_flight', 'http.failed']);
  });
});
