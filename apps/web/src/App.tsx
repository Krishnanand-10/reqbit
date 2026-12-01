import { useEffect, useState } from 'react';
import type { WorkbenchSnapshot } from '@reqbit/contracts';
import type { WorkbenchExtendedController } from './bootstrap.js';

export function App({ controller }: { readonly controller: WorkbenchExtendedController }) {
  const [snapshot, setSnapshot] = useState<WorkbenchSnapshot>(() => controller.getSnapshot());

  useEffect(() => {
    const unsub = controller.subscribe(setSnapshot);
    void controller.init();
    return unsub;
  }, [controller]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', snapshot.theme);
    document.documentElement.classList.toggle('crt-scanlines', snapshot.crtScanlines);
  }, [snapshot.theme, snapshot.crtScanlines]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--rb-bg)] text-[var(--rb-ink)]">
      <header className="h-12 px-4 border-b border-[var(--rb-border)] bg-[var(--rb-surface)] flex items-center justify-between">
        <span className="font-pixel text-sm tracking-wider">REQBIT</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => controller.toggleCrtScanlines()}
            className="px-2 py-1 text-xs font-pixel border border-[var(--rb-border)] rounded-[2px]"
          >
            CRT: {snapshot.crtScanlines ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={() =>
              controller.setTheme(
                snapshot.theme === 'dark-terminal' ? 'paper-light' : 'dark-terminal',
              )
            }
            className="px-2 py-1 text-xs font-pixel border border-[var(--rb-border)] rounded-[2px]"
          >
            {snapshot.theme === 'dark-terminal' ? 'PAPER' : 'TERMINAL'}
          </button>
        </div>
      </header>
      <main className="flex-1 p-6 bg-bayer-dots flex items-center justify-center">
        <div className="p-6 border border-[var(--rb-border)] bg-[var(--rb-surface)] rounded-[2px]">
          <p className="font-pixel text-xs">REQBIT WORKBENCH BEDROCK READY</p>
        </div>
      </main>
    </div>
  );
}
