import { useEffect, useState } from 'react';
import type { WorkbenchSnapshot } from '@reqbit/contracts';
import { CurlModal } from './components/CurlModal.js';
import { DiffView } from './components/DiffView.js';
import { EnvManager } from './components/EnvManager.js';
import { PixelPalOverlay } from './components/PixelPalOverlay.js';
import { RequestBuilder } from './components/RequestBuilder.js';
import { ResponseViewer } from './components/ResponseViewer.js';
import { Sidebar } from './components/Sidebar.js';
import { TopBar } from './components/TopBar.js';
import type { SpriteResolver, WorkbenchAppController } from './types.js';

interface AppProps {
  readonly controller: WorkbenchAppController;
  readonly resolveSprite: SpriteResolver;
}

export function App({ controller, resolveSprite }: AppProps) {
  const [snapshot, setSnapshot] = useState<WorkbenchSnapshot>(() => controller.getSnapshot());
  const [curlModal, setCurlModal] = useState<{
    readonly mode: 'import' | 'export';
    readonly text: string;
  } | null>(null);

  useEffect(() => {
    const unsub = controller.subscribe(setSnapshot);
    void controller.init();
    const timer = window.setInterval(() => {
      controller.tickPixelPal(Date.now());
    }, 650);
    return () => {
      window.clearInterval(timer);
      unsub();
    };
  }, [controller]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', snapshot.theme);
    document.documentElement.classList.toggle('crt-scanlines', snapshot.crtScanlines);
  }, [snapshot.theme, snapshot.crtScanlines]);

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[var(--rb-bg)] text-[var(--rb-ink)]">
      <TopBar
        snapshot={snapshot}
        controller={controller}
        resolveSprite={resolveSprite}
        onOpenCurlImport={() => setCurlModal({ mode: 'import', text: '' })}
        onOpenCurlExport={() => setCurlModal({ mode: 'export', text: controller.exportCurl() })}
      />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar snapshot={snapshot} controller={controller} />

        <main className="flex-1 flex flex-col overflow-hidden">
          {snapshot.activeTab === 'builder' && (
            <>
              <RequestBuilder snapshot={snapshot} controller={controller} />
              <ResponseViewer snapshot={snapshot} />
            </>
          )}
          {snapshot.activeTab === 'diff' && (
            <DiffView snapshot={snapshot} controller={controller} />
          )}
          {snapshot.activeTab === 'env' && (
            <EnvManager snapshot={snapshot} controller={controller} />
          )}
        </main>
      </div>

      <PixelPalOverlay
        pixelPal={snapshot.pixelPal}
        resolveSprite={resolveSprite}
        onDismissToast={(id) => controller.dismissToast(id)}
      />

      {curlModal && (
        <CurlModal
          mode={curlModal.mode}
          initialText={curlModal.text}
          onClose={() => setCurlModal(null)}
          onImport={(cmd) => controller.importCurl(cmd).warnings}
        />
      )}
    </div>
  );
}
