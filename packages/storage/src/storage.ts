import type {
  Collection,
  DomainEventBus,
  EnvProfile,
  HistoryEntry,
  SavedRequest,
  StoragePort,
  StorageSnapshot,
  WorkspaceExportPayload,
} from '@reqbit/contracts';

const STORAGE_KEY = 'reqbit.workspace.v1';
const IDB_NAME = 'reqbit-db';
const IDB_STORE = 'workspace';
const MAX_HISTORY_ENTRIES = 100;

export interface PersistenceAdapter {
  readRaw(): Promise<string | null>;
  writeRaw(raw: string): Promise<void>;
}

export interface StorageDeps {
  readonly adapter?: PersistenceAdapter;
  readonly eventBus?: DomainEventBus;
  readonly nowIsoFn?: () => string;
  readonly dateNowFn?: () => number;
}

export function createMemoryStorageAdapter(initialRaw: string | null = null): PersistenceAdapter {
  let value: string | null = initialRaw;
  return {
    async readRaw() {
      return value;
    },
    async writeRaw(raw: string) {
      value = raw;
    },
  };
}

function openReqbitDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = globalThis.indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
  });
}

export function createBrowserStorageAdapter(): PersistenceAdapter {
  return {
    async readRaw() {
      if (typeof globalThis.indexedDB !== 'undefined') {
        try {
          const db = await openReqbitDb();
          return await new Promise<string | null>((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, 'readonly');
            const req = tx.objectStore(IDB_STORE).get(STORAGE_KEY);
            req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
            req.onerror = () => reject(req.error ?? new Error('IndexedDB read failed'));
          });
        } catch {
          // Fall through to localStorage
        }
      }
      if (typeof globalThis.localStorage !== 'undefined') {
        return globalThis.localStorage.getItem(STORAGE_KEY);
      }
      return null;
    },

    async writeRaw(raw: string) {
      if (typeof globalThis.indexedDB !== 'undefined') {
        try {
          const db = await openReqbitDb();
          await new Promise<void>((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            const req = tx.objectStore(IDB_STORE).put(raw, STORAGE_KEY);
            req.onsuccess = () => resolve();
            req.onerror = () => reject(req.error ?? new Error('IndexedDB write failed'));
          });
          return;
        } catch {
          // Fall through to localStorage
        }
      }
      if (typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.setItem(STORAGE_KEY, raw);
      }
    },
  };
}

function createEmptySnapshot(): StorageSnapshot {
  return {
    collections: [],
    savedRequests: [],
    envProfiles: [
      {
        id: 'env-local',
        name: 'Local',
        variables: [
          {
            id: 'var-base-url',
            key: 'baseUrl',
            value: 'https://httpbin.org',
            enabled: true,
          },
        ],
      },
    ],
    activeEnvId: 'env-local',
    history: [],
  };
}

function upsertById<T extends { readonly id: string }>(
  items: readonly T[],
  next: T,
): readonly T[] {
  const idx = items.findIndex((item) => item.id === next.id);
  if (idx === -1) {
    return [...items, next];
  }
  return items.map((item, i) => (i === idx ? next : item));
}

function isValidSnapshotShape(data: unknown): data is Partial<StorageSnapshot> {
  if (data === null || typeof data !== 'object') return false;
  const record = data as Record<string, unknown>;
  return (
    Array.isArray(record.collections) &&
    Array.isArray(record.savedRequests) &&
    Array.isArray(record.envProfiles) &&
    Array.isArray(record.history)
  );
}

/**
 * Creates a local-first StoragePort implementation with IndexedDB/LocalStorage persistence.
 */
export function createStorage(deps: StorageDeps = {}): StoragePort {
  const adapter =
    deps.adapter ??
    (typeof globalThis.indexedDB !== 'undefined' || typeof globalThis.localStorage !== 'undefined'
      ? createBrowserStorageAdapter()
      : createMemoryStorageAdapter());
  const eventBus = deps.eventBus;
  const nowIsoFn = deps.nowIsoFn ?? (() => new Date().toISOString());
  const dateNowFn = deps.dateNowFn ?? (() => Date.now());

  let cached: StorageSnapshot | null = null;

  async function ensureLoaded(): Promise<StorageSnapshot> {
    if (cached) return cached;
    const raw = await adapter.readRaw();
    if (!raw) {
      cached = createEmptySnapshot();
      return cached;
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      if (isValidSnapshotShape(parsed)) {
        cached = {
          collections: parsed.collections ?? [],
          savedRequests: parsed.savedRequests ?? [],
          envProfiles: parsed.envProfiles ?? [],
          activeEnvId: typeof parsed.activeEnvId === 'string' ? parsed.activeEnvId : null,
          history: parsed.history ?? [],
        };
        return cached;
      }
    } catch {
      // Corrupted JSON falls back to empty snapshot
    }
    cached = createEmptySnapshot();
    return cached;
  }

  async function commit(
    next: StorageSnapshot,
    entity: 'collection' | 'request' | 'env' | 'history' | 'import',
  ): Promise<StorageSnapshot> {
    cached = next;
    await adapter.writeRaw(JSON.stringify(next));
    eventBus?.emit({
      type: 'workspace.saved',
      entity,
      timestampMs: dateNowFn(),
    });
    return next;
  }

  return {
    async loadWorkspace(): Promise<StorageSnapshot> {
      return ensureLoaded();
    },

    async saveCollection(collection: Collection): Promise<StorageSnapshot> {
      const current = await ensureLoaded();
      return commit(
        {
          ...current,
          collections: upsertById(current.collections, collection),
        },
        'collection',
      );
    },

    async deleteCollection(collectionId: string): Promise<StorageSnapshot> {
      const current = await ensureLoaded();
      return commit(
        {
          ...current,
          collections: current.collections.filter((c) => c.id !== collectionId),
          savedRequests: current.savedRequests.map((r) =>
            r.collectionId === collectionId ? { ...r, collectionId: null } : r,
          ),
        },
        'collection',
      );
    },

    async saveRequest(request: SavedRequest): Promise<StorageSnapshot> {
      const current = await ensureLoaded();
      return commit(
        {
          ...current,
          savedRequests: upsertById(current.savedRequests, request),
        },
        'request',
      );
    },

    async deleteRequest(requestId: string): Promise<StorageSnapshot> {
      const current = await ensureLoaded();
      return commit(
        {
          ...current,
          savedRequests: current.savedRequests.filter((r) => r.id !== requestId),
        },
        'request',
      );
    },

    async saveEnvProfile(profile: EnvProfile): Promise<StorageSnapshot> {
      const current = await ensureLoaded();
      return commit(
        {
          ...current,
          envProfiles: upsertById(current.envProfiles, profile),
        },
        'env',
      );
    },

    async deleteEnvProfile(profileId: string): Promise<StorageSnapshot> {
      const current = await ensureLoaded();
      const envProfiles = current.envProfiles.filter((p) => p.id !== profileId);
      const activeEnvId =
        current.activeEnvId === profileId ? (envProfiles[0]?.id ?? null) : current.activeEnvId;
      return commit(
        {
          ...current,
          envProfiles,
          activeEnvId,
        },
        'env',
      );
    },

    async setActiveEnv(profileId: string | null): Promise<StorageSnapshot> {
      const current = await ensureLoaded();
      return commit(
        {
          ...current,
          activeEnvId: profileId,
        },
        'env',
      );
    },

    async appendHistory(entry: HistoryEntry): Promise<StorageSnapshot> {
      const current = await ensureLoaded();
      const history = [entry, ...current.history].slice(0, MAX_HISTORY_ENTRIES);
      return commit(
        {
          ...current,
          history,
        },
        'history',
      );
    },

    async clearHistory(): Promise<StorageSnapshot> {
      const current = await ensureLoaded();
      return commit(
        {
          ...current,
          history: [],
        },
        'history',
      );
    },

    async exportWorkspace(): Promise<WorkspaceExportPayload> {
      const current = await ensureLoaded();
      return {
        schemaVersion: 1,
        exportedAtIso: nowIsoFn(),
        collections: current.collections,
        savedRequests: current.savedRequests,
        envProfiles: current.envProfiles,
        activeEnvId: current.activeEnvId,
        history: current.history,
      };
    },

    async importWorkspace(payload: WorkspaceExportPayload): Promise<StorageSnapshot> {
      if (
        payload === null ||
        typeof payload !== 'object' ||
        payload.schemaVersion !== 1 ||
        !isValidSnapshotShape(payload)
      ) {
        throw new Error('Invalid workspace export payload (expected schemaVersion: 1).');
      }
      const next: StorageSnapshot = {
        collections: payload.collections,
        savedRequests: payload.savedRequests,
        envProfiles: payload.envProfiles,
        activeEnvId: payload.activeEnvId ?? null,
        history: payload.history.slice(0, MAX_HISTORY_ENTRIES),
      };
      return commit(next, 'import');
    },
  };
}
