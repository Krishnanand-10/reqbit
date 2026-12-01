import type {
  Collection,
  DomainEvent,
  DomainEventBus,
  EnvProfile,
  RequestDraft,
  SavedRequest,
  ThemeMode,
  WorkbenchController,
  WorkbenchSnapshot,
  WorkbenchTab,
  WorkspaceExportPayload,
} from '@reqbit/contracts';
import { createCurlCodec } from '@reqbit/curl-codec';
import { createDiffEngine } from '@reqbit/diff-engine';
import { createEnvResolver } from '@reqbit/env-resolver';
import { createHttpRunner } from '@reqbit/http-runner';
import { createPixelPalEngine, getPixelPalSprite } from '@reqbit/pixel-pal';
import { createStorage } from '@reqbit/storage';

export const resolvePixelPalSprite = getPixelPalSprite;

export interface WorkbenchExtendedController extends WorkbenchController {
  init(): Promise<void>;
  loadSavedRequest(request: SavedRequest): void;
  loadHistoryEntry(historyId: string): void;
  saveCurrentRequest(collectionId: string | null, name?: string): Promise<void>;
  deleteSavedRequest(requestId: string): Promise<void>;
  createCollection(name: string): Promise<void>;
  deleteCollection(collectionId: string): Promise<void>;
  saveEnvProfile(profile: EnvProfile): Promise<void>;
  deleteEnvProfile(profileId: string): Promise<void>;
  setActiveEnv(profileId: string | null): Promise<void>;
  clearHistory(): Promise<void>;
  exportWorkspace(): Promise<WorkspaceExportPayload>;
  importWorkspace(payload: WorkspaceExportPayload): Promise<void>;
  dismissToast(toastId: string): void;
  tickPixelPal(nowMs: number): void;
}

export interface BootstrapOptions {
  readonly fetchFn?: typeof fetch;
  readonly reducedMotion?: boolean;
}

function createEventBus(): DomainEventBus {
  const listeners = new Set<(event: DomainEvent) => void>();
  return {
    emit(event: DomainEvent) {
      for (const listener of listeners) {
        listener(event);
      }
    },
    subscribe(listener: (event: DomainEvent) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

function createDefaultDraft(): RequestDraft {
  return {
    id: 'req-default',
    name: 'GET httpbin /anything',
    method: 'GET',
    url: '{{baseUrl}}/anything',
    queryParams: [{ id: 'qp-1', key: 'tool', value: 'reqbit', enabled: true }],
    headers: [{ id: 'h-1', key: 'Accept', value: 'application/json', enabled: true }],
    body: { mode: 'none', raw: '', form: [] },
  };
}

/**
 * Single composition root wiring all @reqbit/* modules into a contract-driven controller.
 */
export function createWorkbenchController(
  options: BootstrapOptions = {},
): WorkbenchExtendedController {
  const eventBus = createEventBus();
  const envResolver = createEnvResolver();
  const curlCodec = createCurlCodec();
  const diffEngine = createDiffEngine();
  const storage = createStorage({ eventBus });
  const httpRunner = createHttpRunner({
    eventBus,
    ...(options.fetchFn ? { fetchFn: options.fetchFn } : {}),
  });
  const pixelPal = createPixelPalEngine({
    reducedMotion: options.reducedMotion ?? false,
  });

  eventBus.subscribe((event) => {
    pixelPal.handleEvent(event);
  });

  let abortController: AbortController | null = null;
  let state: WorkbenchSnapshot = {
    activeTab: 'builder',
    theme: 'dark-terminal',
    crtScanlines: false,
    draft: createDefaultDraft(),
    isSending: false,
    activeResponse: null,
    lastError: null,
    unresolvedEnvTokens: [],
    storage: {
      collections: [],
      savedRequests: [],
      envProfiles: [],
      activeEnvId: null,
      history: [],
    },
    diffPair: [null, null],
    activeDiff: null,
    pixelPal: pixelPal.getSnapshot(),
  };

  const listeners = new Set<(snapshot: WorkbenchSnapshot) => void>();

  function emitSnapshot(): void {
    for (const listener of listeners) {
      listener(state);
    }
  }

  pixelPal.subscribe((pixelPalSnapshot) => {
    state = { ...state, pixelPal: pixelPalSnapshot };
    emitSnapshot();
  });

  function getActiveEnvProfile(): EnvProfile | null {
    const id = state.storage.activeEnvId;
    if (!id) return null;
    return state.storage.envProfiles.find((p) => p.id === id) ?? null;
  }

  function recomputeUnresolved(draft: RequestDraft) {
    return envResolver.resolveRequest(draft, getActiveEnvProfile()).unresolvedTokens;
  }

  function recomputeDiff(pair: readonly [string | null, string | null]) {
    const [leftId, rightId] = pair;
    if (!leftId || !rightId) return null;
    const left = state.storage.history.find((h) => h.id === leftId)?.response ?? null;
    const right = state.storage.history.find((h) => h.id === rightId)?.response ?? null;
    if (!left || !right) return null;
    const diff = diffEngine.diff(left, right);
    eventBus.emit({
      type: 'diff.computed',
      leftId: left.id,
      rightId: right.id,
      timestampMs: Date.now(),
    });
    return diff;
  }

  return {
    getSnapshot(): WorkbenchSnapshot {
      return state;
    },

    subscribe(listener: (snapshot: WorkbenchSnapshot) => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    async init(): Promise<void> {
      const loaded = await storage.loadWorkspace();
      state = {
        ...state,
        storage: loaded,
        unresolvedEnvTokens: recomputeUnresolved(state.draft),
      };
      emitSnapshot();
    },

    updateDraft(draft: RequestDraft): void {
      state = {
        ...state,
        draft,
        unresolvedEnvTokens: recomputeUnresolved(draft),
      };
      emitSnapshot();
    },

    async sendRequest(): Promise<void> {
      if (state.isSending) {
        abortController?.abort();
      }
      abortController = new AbortController();
      const { resolved, unresolvedTokens } = envResolver.resolveRequest(
        state.draft,
        getActiveEnvProfile(),
      );

      state = {
        ...state,
        isSending: true,
        lastError: null,
        unresolvedEnvTokens: unresolvedTokens,
      };
      emitSnapshot();

      try {
        const response = await httpRunner.execute(resolved, {
          signal: abortController.signal,
        });
        const nextStorage = await storage.appendHistory({
          id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          request: state.draft,
          response,
          errorMessage: null,
          executedAtIso: response.telemetry.completedAtIso,
        });
        state = {
          ...state,
          isSending: false,
          activeResponse: response,
          storage: nextStorage,
        };
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        const nextStorage = await storage.appendHistory({
          id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          request: state.draft,
          response: null,
          errorMessage: message,
          executedAtIso: new Date().toISOString(),
        });
        state = {
          ...state,
          isSending: false,
          lastError: message,
          storage: nextStorage,
        };
      } finally {
        abortController = null;
        emitSnapshot();
      }
    },

    cancelRequest(): void {
      abortController?.abort();
    },

    importCurl(curlCommand: string): { readonly warnings: readonly string[] } {
      const parsed = curlCodec.parse(curlCommand);
      const nextDraft: RequestDraft = {
        ...parsed.draft,
        id: `req-${Date.now()}`,
      };
      eventBus.emit({
        type: 'curl.imported',
        requestId: nextDraft.id,
        warningCount: parsed.warnings.length,
        timestampMs: Date.now(),
      });
      state = {
        ...state,
        draft: nextDraft,
        unresolvedEnvTokens: recomputeUnresolved(nextDraft),
        activeTab: 'builder',
      };
      emitSnapshot();
      return { warnings: parsed.warnings };
    },

    exportCurl(): string {
      const { resolved } = envResolver.resolveRequest(state.draft, getActiveEnvProfile());
      const output = curlCodec.format(resolved, { multiline: true });
      eventBus.emit({
        type: 'curl.exported',
        requestId: state.draft.id,
        timestampMs: Date.now(),
      });
      return output;
    },

    setTheme(theme: ThemeMode): void {
      state = { ...state, theme };
      eventBus.emit({
        type: 'ui.theme_changed',
        theme,
        crtEnabled: state.crtScanlines,
        timestampMs: Date.now(),
      });
      emitSnapshot();
    },

    toggleCrtScanlines(): void {
      const crtScanlines = !state.crtScanlines;
      state = { ...state, crtScanlines };
      eventBus.emit({
        type: 'ui.theme_changed',
        theme: state.theme,
        crtEnabled: crtScanlines,
        timestampMs: Date.now(),
      });
      emitSnapshot();
    },

    setActiveTab(tab: WorkbenchTab): void {
      state = { ...state, activeTab: tab };
      emitSnapshot();
    },

    selectDiffPair(leftHistoryId: string | null, rightHistoryId: string | null): void {
      const diffPair: readonly [string | null, string | null] = [leftHistoryId, rightHistoryId];
      state = {
        ...state,
        diffPair,
        activeDiff: recomputeDiff(diffPair),
      };
      emitSnapshot();
    },

    loadSavedRequest(saved: SavedRequest): void {
      state = {
        ...state,
        draft: saved.draft,
        unresolvedEnvTokens: recomputeUnresolved(saved.draft),
        activeTab: 'builder',
      };
      emitSnapshot();
    },

    loadHistoryEntry(historyId: string): void {
      const entry = state.storage.history.find((h) => h.id === historyId);
      if (!entry) return;
      state = {
        ...state,
        draft: entry.request,
        activeResponse: entry.response,
        lastError: entry.errorMessage,
        unresolvedEnvTokens: recomputeUnresolved(entry.request),
        activeTab: 'builder',
      };
      emitSnapshot();
    },

    async saveCurrentRequest(collectionId: string | null, name?: string): Promise<void> {
      const nowIso = new Date().toISOString();
      const draftToSave: RequestDraft = {
        ...state.draft,
        name: name?.trim() || state.draft.name || state.draft.url || 'Untitled Request',
      };
      const saved: SavedRequest = {
        id: draftToSave.id,
        collectionId,
        draft: draftToSave,
        updatedAtIso: nowIso,
      };
      const nextStorage = await storage.saveRequest(saved);
      state = {
        ...state,
        draft: draftToSave,
        storage: nextStorage,
      };
      emitSnapshot();
    },

    async deleteSavedRequest(requestId: string): Promise<void> {
      const nextStorage = await storage.deleteRequest(requestId);
      state = { ...state, storage: nextStorage };
      emitSnapshot();
    },

    async createCollection(name: string): Promise<void> {
      const nowIso = new Date().toISOString();
      const col: Collection = {
        id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim() || 'New Collection',
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
      };
      const nextStorage = await storage.saveCollection(col);
      state = { ...state, storage: nextStorage };
      emitSnapshot();
    },

    async deleteCollection(collectionId: string): Promise<void> {
      const nextStorage = await storage.deleteCollection(collectionId);
      state = { ...state, storage: nextStorage };
      emitSnapshot();
    },

    async saveEnvProfile(profile: EnvProfile): Promise<void> {
      const nextStorage = await storage.saveEnvProfile(profile);
      state = {
        ...state,
        storage: nextStorage,
        unresolvedEnvTokens: recomputeUnresolved(state.draft),
      };
      emitSnapshot();
    },

    async deleteEnvProfile(profileId: string): Promise<void> {
      const nextStorage = await storage.deleteEnvProfile(profileId);
      state = {
        ...state,
        storage: nextStorage,
        unresolvedEnvTokens: recomputeUnresolved(state.draft),
      };
      emitSnapshot();
    },

    async setActiveEnv(profileId: string | null): Promise<void> {
      const nextStorage = await storage.setActiveEnv(profileId);
      state = {
        ...state,
        storage: nextStorage,
        unresolvedEnvTokens: recomputeUnresolved(state.draft),
      };
      emitSnapshot();
    },

    async clearHistory(): Promise<void> {
      const nextStorage = await storage.clearHistory();
      state = {
        ...state,
        storage: nextStorage,
        diffPair: [null, null],
        activeDiff: null,
      };
      emitSnapshot();
    },

    async exportWorkspace(): Promise<WorkspaceExportPayload> {
      return storage.exportWorkspace();
    },

    async importWorkspace(payload: WorkspaceExportPayload): Promise<void> {
      const nextStorage = await storage.importWorkspace(payload);
      state = {
        ...state,
        storage: nextStorage,
        unresolvedEnvTokens: recomputeUnresolved(state.draft),
      };
      emitSnapshot();
    },

    dismissToast(toastId: string): void {
      pixelPal.dismissToast(toastId);
    },

    tickPixelPal(nowMs: number): void {
      pixelPal.tick(nowMs);
    },
  };
}
