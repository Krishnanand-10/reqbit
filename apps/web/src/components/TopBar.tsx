import { useRef } from 'react';
import type { WorkbenchSnapshot, WorkbenchTab, WorkspaceExportPayload } from '@reqbit/contracts';
import type { SpriteResolver, WorkbenchAppController } from '../types.js';
import { PixelPalSprite } from './PixelPalSprite.js';

interface TopBarProps {
  readonly snapshot: WorkbenchSnapshot;
  readonly controller: WorkbenchAppController;
  readonly resolveSprite: SpriteResolver;
  readonly onOpenCurlImport: () => void;
  readonly onOpenCurlExport: () => void;
}

const TABS: readonly { readonly id: WorkbenchTab; readonly label: string }[] = [
  { id: 'builder', label: 'BUILDER' },
  { id: 'diff', label: 'DIFF' },
  { id: 'env', label: '.ENV' },
];

export function TopBar({
  snapshot,
  controller,
  resolveSprite,
  onOpenCurlImport,
  onOpenCurlExport,
}: TopBarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const frame = resolveSprite(
    snapshot.pixelPal.palId,
    snapshot.pixelPal.mood,
    snapshot.pixelPal.frameIndex,
  );

  async function handleExportJson() {
    const payload = await controller.exportWorkspace();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reqbit-workspace-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportJson(file: File) {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as WorkspaceExportPayload;
      await controller.importWorkspace(parsed);
    } catch {
      // Invalid JSON ignored safely
    }
  }

  return (
    <header className="h-12 px-3 border-b border-[var(--rb-border)] bg-[var(--rb-surface)] flex items-center justify-between gap-2 overflow-x-auto">
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-2 pr-2 border-r border-[var(--rb-border)]">
          <PixelPalSprite frame={frame} sizePx={20} />
          <span className="font-pixel text-sm tracking-wider text-[var(--rb-ink)]">REQBIT</span>
        </div>

        <nav className="flex items-center gap-1" aria-label="Workbench Views">
          {TABS.map((tab) => {
            const active = snapshot.activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => controller.setActiveTab(tab.id)}
                className={`px-2.5 py-1 text-[11px] font-pixel border rounded-[2px] transition-colors ${
                  active
                    ? 'border-[var(--rb-ink)] bg-[var(--rb-surface-alt)] text-[var(--rb-ink)]'
                    : 'border-transparent text-[var(--rb-muted)] hover:border-[var(--rb-border)] hover:text-[var(--rb-ink)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <select
          aria-label="Active Environment"
          value={snapshot.storage.activeEnvId ?? ''}
          onChange={(e) => void controller.setActiveEnv(e.target.value || null)}
          className="h-7 px-2 text-xs font-mono-code border border-[var(--rb-border)] bg-[var(--rb-surface-alt)] text-[var(--rb-ink)] rounded-[2px] outline-none"
        >
          <option value="">No Env</option>
          {snapshot.storage.envProfiles.map((env) => (
            <option key={env.id} value={env.id}>
              env: {env.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onOpenCurlImport}
          className="h-7 px-2 text-[10px] font-pixel border border-[var(--rb-border)] bg-[var(--rb-surface-alt)] hover:border-[var(--rb-ink)] rounded-[2px]"
        >
          IMPORT cURL
        </button>

        <button
          type="button"
          onClick={onOpenCurlExport}
          className="h-7 px-2 text-[10px] font-pixel border border-[var(--rb-border)] bg-[var(--rb-surface-alt)] hover:border-[var(--rb-ink)] rounded-[2px]"
        >
          EXPORT cURL
        </button>

        <button
          type="button"
          onClick={() => void handleExportJson()}
          className="h-7 px-2 text-[10px] font-pixel border border-[var(--rb-border)] bg-[var(--rb-surface-alt)] hover:border-[var(--rb-ink)] rounded-[2px]"
          title="Export workspace JSON"
        >
          BACKUP
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="h-7 px-2 text-[10px] font-pixel border border-[var(--rb-border)] bg-[var(--rb-surface-alt)] hover:border-[var(--rb-ink)] rounded-[2px]"
          title="Import workspace JSON"
        >
          RESTORE
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleImportJson(file);
            e.target.value = '';
          }}
        />

        <button
          type="button"
          onClick={() => controller.toggleCrtScanlines()}
          className={`h-7 px-2 text-[10px] font-pixel border rounded-[2px] ${
            snapshot.crtScanlines
              ? 'border-[#22c55e] text-[#22c55e]'
              : 'border-[var(--rb-border)] text-[var(--rb-muted)]'
          }`}
        >
          CRT:{snapshot.crtScanlines ? 'ON' : 'OFF'}
        </button>

        <button
          type="button"
          onClick={() =>
            controller.setTheme(
              snapshot.theme === 'dark-terminal' ? 'paper-light' : 'dark-terminal',
            )
          }
          className="h-7 px-2 text-[10px] font-pixel border border-[var(--rb-border)] hover:border-[var(--rb-ink)] rounded-[2px]"
        >
          {snapshot.theme === 'dark-terminal' ? 'PAPER' : 'TERMINAL'}
        </button>
      </div>
    </header>
  );
}
