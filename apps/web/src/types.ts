import type {
  EnvProfile,
  HttpMethod,
  PixelPalId,
  PixelPalMood,
  PixelPalSpriteFrame,
  SavedRequest,
  WorkbenchController,
  WorkspaceExportPayload,
} from '@reqbit/contracts';

export interface WorkbenchAppController extends WorkbenchController {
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

export type SpriteResolver = (
  palId: PixelPalId,
  mood: PixelPalMood,
  frameIndex: number,
) => PixelPalSpriteFrame;

export const HTTP_METHODS: readonly HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

export const METHOD_BADGE_CLASSES: Readonly<Record<HttpMethod, string>> = {
  GET: 'text-[#22c55e] border-[#22c55e]/50 bg-[#22c55e]/10',
  POST: 'text-[#38bdf8] border-[#38bdf8]/50 bg-[#38bdf8]/10',
  PUT: 'text-[#f59e0b] border-[#f59e0b]/50 bg-[#f59e0b]/10',
  PATCH: 'text-[#a855f7] border-[#a855f7]/50 bg-[#a855f7]/10',
  DELETE: 'text-[#ef4444] border-[#ef4444]/50 bg-[#ef4444]/10',
};

export function getStatusBadgeClass(status: number): string {
  if (status >= 200 && status < 300) {
    return 'text-[#22c55e] border-[#22c55e] bg-[#22c55e]/10';
  }
  if (status >= 400 && status < 500) {
    return 'text-[#f59e0b] border-[#f59e0b] bg-[#f59e0b]/10';
  }
  if (status >= 500) {
    return 'text-[#ef4444] border-[#ef4444] bg-[#ef4444]/10';
  }
  return 'text-[#38bdf8] border-[#38bdf8] bg-[#38bdf8]/10';
}
