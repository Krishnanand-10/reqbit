import type { EnvProfile } from './env.js';
import type { RequestDraft, ResponseSnapshot } from './http.js';

export interface SavedRequest {
  readonly id: string;
  readonly collectionId: string | null;
  readonly draft: RequestDraft;
  readonly updatedAtIso: string;
}

export interface Collection {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly createdAtIso: string;
  readonly updatedAtIso: string;
}

export interface HistoryEntry {
  readonly id: string;
  readonly request: RequestDraft;
  readonly response: ResponseSnapshot | null;
  readonly errorMessage: string | null;
  readonly executedAtIso: string;
}

export interface WorkspaceExportPayload {
  readonly schemaVersion: 1;
  readonly exportedAtIso: string;
  readonly collections: readonly Collection[];
  readonly savedRequests: readonly SavedRequest[];
  readonly envProfiles: readonly EnvProfile[];
  readonly activeEnvId: string | null;
  readonly history: readonly HistoryEntry[];
}

export interface StorageSnapshot {
  readonly collections: readonly Collection[];
  readonly savedRequests: readonly SavedRequest[];
  readonly envProfiles: readonly EnvProfile[];
  readonly activeEnvId: string | null;
  readonly history: readonly HistoryEntry[];
}

export interface StoragePort {
  loadWorkspace(): Promise<StorageSnapshot>;
  saveCollection(collection: Collection): Promise<StorageSnapshot>;
  deleteCollection(collectionId: string): Promise<StorageSnapshot>;
  saveRequest(request: SavedRequest): Promise<StorageSnapshot>;
  deleteRequest(requestId: string): Promise<StorageSnapshot>;
  saveEnvProfile(profile: EnvProfile): Promise<StorageSnapshot>;
  deleteEnvProfile(profileId: string): Promise<StorageSnapshot>;
  setActiveEnv(profileId: string | null): Promise<StorageSnapshot>;
  appendHistory(entry: HistoryEntry): Promise<StorageSnapshot>;
  clearHistory(): Promise<StorageSnapshot>;
  exportWorkspace(): Promise<WorkspaceExportPayload>;
  importWorkspace(payload: WorkspaceExportPayload): Promise<StorageSnapshot>;
}
