import { describe, expect, it } from 'vitest';
import type { EnvProfile, RequestDraft } from '@reqbit/contracts';
import { createEnvResolver } from '../index.js';

const resolver = createEnvResolver();

const sampleProfile: EnvProfile = {
  id: 'env-dev',
  name: 'Development',
  variables: [
    { id: 'v1', key: 'baseUrl', value: 'https://api.example.com', enabled: true },
    { id: 'v2', key: 'token', value: 'secret-123', enabled: true, secret: true },
    { id: 'v3', key: 'disabledVar', value: 'should-not-apply', enabled: false },
    { id: 'v4', key: 'override', value: 'first', enabled: true },
    { id: 'v5', key: 'override', value: 'second', enabled: true },
  ],
};

describe('createEnvResolver', () => {
  it('extracts unique tokens in order of first appearance', () => {
    const tokens = resolver.extractTokens(
      '{{baseUrl}}/users/{{ userId }}?token={{token}}&dup={{baseUrl}}&empty={{}}',
    );
    expect(tokens).toEqual(['baseUrl', 'userId', 'token']);
  });

  it('resolves strings using enabled variables and preserves missing tokens', () => {
    const result = resolver.resolveString(
      '{{ baseUrl }}/v1?auth={{token}}&off={{disabledVar}}&miss={{missing}}&ov={{override}}',
      sampleProfile,
    );
    expect(result).toBe(
      'https://api.example.com/v1?auth=secret-123&off={{disabledVar}}&miss={{missing}}&ov=second',
    );
  });

  it('handles null profile gracefully', () => {
    expect(resolver.resolveString('{{baseUrl}}/ping', null)).toBe('{{baseUrl}}/ping');
  });

  it('resolves an entire RequestDraft immutably and reports unresolved tokens', () => {
    const draft: RequestDraft = {
      id: 'req-1',
      name: 'Create Item',
      method: 'POST',
      url: '{{baseUrl}}/items/{{itemId}}',
      queryParams: [
        { id: 'q1', key: 'env', value: '{{override}}', enabled: true },
        { id: 'q2', key: 'skip', value: '{{missingParam}}', enabled: false },
      ],
      headers: [
        { id: 'h1', key: 'Authorization', value: 'Bearer {{token}}', enabled: true },
      ],
      body: {
        mode: 'json',
        raw: '{"token":"{{token}}","missing":"{{bodyMissing}}"}',
        form: [{ id: 'f1', key: 'k', value: '{{baseUrl}}', enabled: true }],
      },
    };

    const { resolved, unresolvedTokens, substitutedKeys } = resolver.resolveRequest(
      draft,
      sampleProfile,
    );

    expect(resolved.url).toBe('https://api.example.com/items/{{itemId}}');
    expect(resolved.queryParams[0]?.value).toBe('second');
    expect(resolved.queryParams[1]?.value).toBe('{{missingParam}}');
    expect(resolved.headers[0]?.value).toBe('Bearer secret-123');
    expect(resolved.body.raw).toBe('{"token":"secret-123","missing":"{{bodyMissing}}"}');
    expect(resolved.body.form[0]?.value).toBe('https://api.example.com');

    // Original draft must remain untouched
    expect(draft.url).toBe('{{baseUrl}}/items/{{itemId}}');

    expect(substitutedKeys).toEqual(['baseUrl', 'override', 'token']);
    expect(unresolvedTokens).toEqual([
      { token: 'itemId', location: 'url', reason: 'missing_variable' },
      { token: 'bodyMissing', location: 'body', reason: 'missing_variable' },
    ]);
  });
});
