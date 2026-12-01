import { useState } from 'react';
import type { WorkbenchSnapshot } from '@reqbit/contracts';
import {
  getStatusBadgeClass,
  METHOD_BADGE_CLASSES,
  type WorkbenchAppController,
} from '../types.js';

interface SidebarProps {
  readonly snapshot: WorkbenchSnapshot;
  readonly controller: WorkbenchAppController;
}

export function Sidebar({ snapshot, controller }: SidebarProps) {
  const [newColName, setNewColName] = useState('');
  const [section, setSection] = useState<'collections' | 'history'>('collections');

  async function handleCreateCollection(e: React.FormEvent) {
    e.preventDefault();
    if (!newColName.trim()) return;
    await controller.createCollection(newColName.trim());
    setNewColName('');
  }

  return (
    <aside className="w-72 shrink-0 border-r border-[var(--rb-border)] bg-[var(--rb-surface)] flex flex-col overflow-hidden">
      <div className="grid grid-cols-2 border-b border-[var(--rb-border)]">
        <button
          type="button"
          onClick={() => setSection('collections')}
          className={`py-2 text-[10px] font-pixel border-r border-[var(--rb-border)] ${
            section === 'collections'
              ? 'bg-[var(--rb-surface-alt)] text-[var(--rb-ink)]'
              : 'text-[var(--rb-muted)]'
          }`}
        >
          SAVED ({snapshot.storage.savedRequests.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('history')}
          className={`py-2 text-[10px] font-pixel ${
            section === 'history'
              ? 'bg-[var(--rb-surface-alt)] text-[var(--rb-ink)]'
              : 'text-[var(--rb-muted)]'
          }`}
        >
          HISTORY ({snapshot.storage.history.length})
        </button>
      </div>

      {section === 'collections' ? (
        <div className="flex-1 flex flex-col overflow-y-auto p-3 gap-3">
          <form onSubmit={(e) => void handleCreateCollection(e)} className="flex gap-1.5">
            <input
              type="text"
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
              placeholder="New collection..."
              className="flex-1 min-w-0 px-2 py-1 text-xs font-mono-code border border-[var(--rb-border)] bg-[var(--rb-bg)] rounded-[2px] outline-none"
            />
            <button
              type="submit"
              className="px-2 py-1 text-[10px] font-pixel border border-[var(--rb-border)] bg-[var(--rb-surface-alt)] hover:border-[var(--rb-ink)] rounded-[2px]"
            >
              +COL
            </button>
          </form>

          {snapshot.storage.collections.map((col) => {
            const items = snapshot.storage.savedRequests.filter((r) => r.collectionId === col.id);
            return (
              <div key={col.id} className="border border-[var(--rb-border)] rounded-[2px]">
                <div className="px-2.5 py-1.5 bg-[var(--rb-surface-alt)] border-b border-[var(--rb-border)] flex items-center justify-between">
                  <span className="font-pixel text-[10px] truncate">{col.name}</span>
                  <button
                    type="button"
                    onClick={() => void controller.deleteCollection(col.id)}
                    className="text-[10px] font-pixel text-[var(--rb-muted)] hover:text-[#ef4444]"
                    title="Delete collection"
                  >
                    X
                  </button>
                </div>
                <div className="divide-y divide-[var(--rb-border)]">
                  {items.length === 0 ? (
                    <p className="p-2 text-[11px] font-mono-code text-[var(--rb-muted)]">
                      Empty collection
                    </p>
                  ) : (
                    items.map((req) => (
                      <div
                        key={req.id}
                        className="px-2 py-1.5 flex items-center justify-between gap-2 hover:bg-[var(--rb-surface-alt)]"
                      >
                        <button
                          type="button"
                          onClick={() => controller.loadSavedRequest(req)}
                          className="flex-1 min-w-0 flex items-center gap-1.5 text-left"
                        >
                          <span
                            className={`px-1 py-0.5 text-[9px] font-pixel border rounded-[2px] ${
                              METHOD_BADGE_CLASSES[req.draft.method]
                            }`}
                          >
                            {req.draft.method}
                          </span>
                          <span className="text-xs font-mono-code truncate">{req.draft.name}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void controller.deleteSavedRequest(req.id)}
                          className="text-[10px] font-pixel text-[var(--rb-muted)] hover:text-[#ef4444]"
                        >
                          X
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}

          {snapshot.storage.savedRequests.filter((r) => r.collectionId === null).length > 0 && (
            <div className="border border-[var(--rb-border)] rounded-[2px]">
              <div className="px-2.5 py-1.5 bg-[var(--rb-surface-alt)] border-b border-[var(--rb-border)]">
                <span className="font-pixel text-[10px]">UNGROUPED</span>
              </div>
              <div className="divide-y divide-[var(--rb-border)]">
                {snapshot.storage.savedRequests
                  .filter((r) => r.collectionId === null)
                  .map((req) => (
                    <div
                      key={req.id}
                      className="px-2 py-1.5 flex items-center justify-between gap-2 hover:bg-[var(--rb-surface-alt)]"
                    >
                      <button
                        type="button"
                        onClick={() => controller.loadSavedRequest(req)}
                        className="flex-1 min-w-0 flex items-center gap-1.5 text-left"
                      >
                        <span
                          className={`px-1 py-0.5 text-[9px] font-pixel border rounded-[2px] ${
                            METHOD_BADGE_CLASSES[req.draft.method]
                          }`}
                        >
                          {req.draft.method}
                        </span>
                        <span className="text-xs font-mono-code truncate">{req.draft.name}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void controller.deleteSavedRequest(req.id)}
                        className="text-[10px] font-pixel text-[var(--rb-muted)] hover:text-[#ef4444]"
                      >
                        X
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {snapshot.storage.collections.length === 0 &&
            snapshot.storage.savedRequests.length === 0 && (
              <div className="p-4 border border-[var(--rb-border)] bg-bayer-dots rounded-[2px] text-center">
                <p className="font-pixel text-[10px] text-[var(--rb-muted)]">NO SAVED REQUESTS</p>
              </div>
            )}
        </div>
      ) : (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="p-2 border-b border-[var(--rb-border)] flex justify-end">
            <button
              type="button"
              onClick={() => void controller.clearHistory()}
              className="px-2 py-0.5 text-[10px] font-pixel border border-[var(--rb-border)] hover:border-[#ef4444] hover:text-[#ef4444] rounded-[2px]"
            >
              CLEAR
            </button>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-[var(--rb-border)]">
            {snapshot.storage.history.length === 0 ? (
              <div className="m-3 p-4 border border-[var(--rb-border)] bg-bayer-dots rounded-[2px] text-center">
                <p className="font-pixel text-[10px] text-[var(--rb-muted)]">NO HISTORY YET</p>
              </div>
            ) : (
              snapshot.storage.history.map((entry) => (
                <div
                  key={entry.id}
                  className="p-2.5 hover:bg-[var(--rb-surface-alt)] flex flex-col gap-1"
                >
                  <button
                    type="button"
                    onClick={() => controller.loadHistoryEntry(entry.id)}
                    className="flex items-center justify-between gap-2 text-left"
                  >
                    <span
                      className={`px-1 py-0.5 text-[9px] font-pixel border rounded-[2px] ${
                        METHOD_BADGE_CLASSES[entry.request.method]
                      }`}
                    >
                      {entry.request.method}
                    </span>
                    {entry.response ? (
                      <span
                        className={`px-1 py-0.5 text-[9px] font-pixel border rounded-[2px] ${getStatusBadgeClass(
                          entry.response.status,
                        )}`}
                      >
                        {entry.response.status} · {entry.response.telemetry.durationMs}ms
                      </span>
                    ) : (
                      <span className="px-1 py-0.5 text-[9px] font-pixel border border-[#ef4444] text-[#ef4444] rounded-[2px]">
                        ERR
                      </span>
                    )}
                  </button>
                  <span className="text-[11px] font-mono-code text-[var(--rb-muted)] truncate">
                    {entry.request.url}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
