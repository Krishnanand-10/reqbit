import type { ResponseDiffSnapshot } from './diff.js';
import type { EnvResolutionIssue } from './env.js';
import type { RequestDraft, ResponseSnapshot } from './http.js';
import type { PixelPalSnapshot } from './pixel-pal.js';
import type { StorageSnapshot } from './storage.js';

export type ThemeMode = 'dark-terminal' | 'paper-light';

export type WorkbenchTab = 'builder' | 'diff' | 'env';

export interface WorkbenchSnapshot {
  readonly activeTab: WorkbenchTab;
  readonly theme: ThemeMode;
  readonly crtScanlines: boolean;
  readonly draft: RequestDraft;
  readonly isSending: boolean;
  readonly activeResponse: ResponseSnapshot | null;
  readonly lastError: string | null;
  readonly unresolvedEnvTokens: readonly EnvResolutionIssue[];
  readonly storage: StorageSnapshot;
  readonly diffPair: readonly [string | null, string | null];
  readonly activeDiff: ResponseDiffSnapshot | null;
  readonly pixelPal: PixelPalSnapshot;
}

export interface WorkbenchController {
  getSnapshot(): WorkbenchSnapshot;
  subscribe(listener: (snapshot: WorkbenchSnapshot) => void): () => void;
  updateDraft(draft: RequestDraft): void;
  sendRequest(): Promise<void>;
  cancelRequest(): void;
  importCurl(curlCommand: string): { readonly warnings: readonly string[] };
  exportCurl(): string;
  setTheme(theme: ThemeMode): void;
  toggleCrtScanlines(): void;
  setActiveTab(tab: WorkbenchTab): void;
  selectDiffPair(leftHistoryId: string | null, rightHistoryId: string | null): void;
}
