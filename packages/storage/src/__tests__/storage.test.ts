import { describe, expect, it } from 'vitest';
import type { Collection, EnvProfile, HistoryEntry, SavedRequest } from '@reqbit/contracts';
import { createMemoryStorageAdapter, createStorage } from '../index.js';

describe('createStorage', () => {
  it('persists collections, saved requests, and env profiles across instances', async () => {
    const adapter = createMemoryStorageAdapter();
    const storage1 = createStorage({ adapter });

    const initial = await storage1.loadWorkspace();
    expect(initial.envProfiles.length).toBe(1);
    expect(initial.activeEnvId).toBe('env-local');

    const col: Collection = {
      id: 'col-1',
      name: 'Auth',
      createdAtIso: '2026-01-01T00:00:00.000Z',
      updatedAtIso: '2026-01-01T00:00:00.000Z',
    };
    await storage1.saveCollection(col);

    const req: SavedRequest = {
      id: 'sr-1',
      collectionId: 'col-1',
      updatedAtIso: '2026-01-01T00:00:00.000Z',
      draft: {
        id: 'sr-1',
        name: 'Login',
        method: 'POST',
        url: '{{baseUrl}}/login',
        queryParams: [],
        headers: [],
        body: { mode: 'json', raw: '{}', form: [] },
      },
    };
    await storage1.saveRequest(req);

    const prodEnv: EnvProfile = {
      id: 'env-prod',
      name: 'Prod',
      variables: [{ id: 'v1', key: 'baseUrl', value: 'https://prod.example.com', enabled: true }],
    };
    await storage1.saveEnvProfile(prodEnv);
    await storage1.setActiveEnv('env-prod');

    const storage2 = createStorage({ adapter });
    const reloaded = await storage2.loadWorkspace();
    expect(reloaded.collections).toHaveLength(1);
    expect(reloaded.savedRequests).toHaveLength(1);
    expect(reloaded.activeEnvId).toBe('env-prod');
  });

  it('caps history at 100 entries and validates workspace export/import', async () => {
    const adapter = createMemoryStorageAdapter();
    const storage = createStorage({ adapter, nowIsoFn: () => '2026-01-01T00:00:00.000Z' });

    for (let i = 0; i < 105; i += 1) {
      const entry: HistoryEntry = {
        id: `h-${i}`,
        request: {
          id: `r-${i}`,
          name: `Req ${i}`,
          method: 'GET',
          url: 'https://example.com',
          queryParams: [],
          headers: [],
          body: { mode: 'none', raw: '', form: [] },
        },
        response: null,
        errorMessage: null,
        executedAtIso: '2026-01-01T00:00:00.000Z',
      };
      await storage.appendHistory(entry);
    }

    const exported = await storage.exportWorkspace();
    expect(exported.schemaVersion).toBe(1);
    expect(exported.history).toHaveLength(100);
    expect(exported.history[0]?.id).toBe('h-104');

    await expect(
      storage.importWorkspace({ ...exported, schemaVersion: 2 as unknown as 1 }),
    ).rejects.toThrow(/Invalid workspace export payload/);
  });
});
