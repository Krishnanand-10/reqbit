import { describe, expect, it } from 'vitest';
import type { RequestDraft } from '@reqbit/contracts';
import { createCurlCodec } from '../index.js';

const codec = createCurlCodec();

describe('createCurlCodec', () => {
  it('parses a multiline POST cURL with headers, query params, and JSON body', () => {
    const cmd = `curl -X POST 'https://api.example.com/v1/users?role=admin&active=true' \\
      -H 'Content-Type: application/json' \\
      -H "Authorization: Bearer {{token}}" \\
      --data-raw '{"name":"Ada"}'`;

    const { draft, warnings } = codec.parse(cmd);
    expect(warnings).toEqual([]);
    expect(draft.method).toBe('POST');
    expect(draft.url).toBe('https://api.example.com/v1/users');
    expect(draft.queryParams.map((q) => [q.key, q.value])).toEqual([
      ['role', 'admin'],
      ['active', 'true'],
    ]);
    expect(draft.headers.map((h) => [h.key, h.value])).toEqual([
      ['Content-Type', 'application/json'],
      ['Authorization', 'Bearer {{token}}'],
    ]);
    expect(draft.body.mode).toBe('json');
    expect(draft.body.raw).toBe('{"name":"Ada"}');
  });

  it('infers POST when -d is passed without -X and handles -G for GET query params', () => {
    const postResult = codec.parse(`curl https://httpbin.org/post -d 'hello=world'`);
    expect(postResult.draft.method).toBe('POST');
    expect(postResult.draft.body.mode).toBe('raw');

    const getResult = codec.parse(`curl -G https://httpbin.org/get -d 'q=reqbit'`);
    expect(getResult.draft.method).toBe('GET');
    expect(getResult.draft.body.mode).toBe('none');
    expect(getResult.draft.queryParams[0]).toMatchObject({ key: 'q', value: 'reqbit' });
  });

  it('warns on unsupported flags without crashing', () => {
    const { draft, warnings } = codec.parse(`curl --insecure https://example.com`);
    expect(draft.url).toBe('https://example.com');
    expect(warnings.length).toBe(1);
  });

  it('formats a RequestDraft and roundtrips cleanly', () => {
    const draft: RequestDraft = {
      id: 'r1',
      name: 'Patch User',
      method: 'PATCH',
      url: 'https://api.example.com/users/1',
      queryParams: [{ id: 'q1', key: 'verbose', value: '1', enabled: true }],
      headers: [
        { id: 'h1', key: 'Content-Type', value: 'application/json', enabled: true },
        { id: 'h2', key: 'X-Disabled', value: 'skip', enabled: false },
      ],
      body: { mode: 'json', raw: '{"bio":"it\'s fast"}', form: [] },
    };

    const formatted = codec.format(draft, { multiline: true });
    expect(formatted).toContain('-X PATCH');
    expect(formatted).toContain("'https://api.example.com/users/1?verbose=1'");
    expect(formatted).not.toContain('X-Disabled');

    const reparsed = codec.parse(formatted);
    expect(reparsed.draft.method).toBe('PATCH');
    expect(reparsed.draft.url).toBe('https://api.example.com/users/1');
    expect(reparsed.draft.body.raw).toBe('{"bio":"it\'s fast"}');
  });
});
