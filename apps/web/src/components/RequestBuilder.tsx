import { useState } from 'react';
import type { HttpMethod, RequestBodyMode, WorkbenchSnapshot } from '@reqbit/contracts';
import {
  HTTP_METHODS,
  METHOD_BADGE_CLASSES,
  type WorkbenchAppController,
} from '../types.js';
import { KeyValueEditor } from './KeyValueEditor.js';

interface RequestBuilderProps {
  readonly snapshot: WorkbenchSnapshot;
  readonly controller: WorkbenchAppController;
}

const BODY_MODES: readonly RequestBodyMode[] = ['none', 'json', 'raw', 'form'];

export function RequestBuilder({ snapshot, controller }: RequestBuilderProps) {
  const [activeSubTab, setActiveSubTab] = useState<'params' | 'headers' | 'body'>('params');
  const [saveColId, setSaveColId] = useState<string>('');
  const { draft } = snapshot;

  return (
    <section className="flex flex-col border-b border-[var(--rb-border)] bg-[var(--rb-surface)]">
      {/* URL & Action Bar */}
      <div className="p-3 flex flex-wrap items-center gap-2 border-b border-[var(--rb-border)]">
        <select
          aria-label="HTTP Method"
          value={draft.method}
          onChange={(e) =>
            controller.updateDraft({ ...draft, method: e.target.value as HttpMethod })
          }
          className={`h-9 px-2.5 font-pixel text-xs border rounded-[2px] outline-none bg-[var(--rb-surface-alt)] ${
            METHOD_BADGE_CLASSES[draft.method]
          }`}
        >
          {HTTP_METHODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <input
          type="text"
          aria-label="Request URL"
          value={draft.url}
          onChange={(e) => controller.updateDraft({ ...draft, url: e.target.value })}
          placeholder="https://api.example.com/v1/resource or {{baseUrl}}/anything"
          className="flex-1 min-w-[220px] h-9 px-3 text-sm font-mono-code border border-[var(--rb-border)] bg-[var(--rb-bg)] text-[var(--rb-ink)] rounded-[2px] outline-none focus:border-[var(--rb-ink)]"
        />

        {snapshot.isSending ? (
          <button
            type="button"
            onClick={() => controller.cancelRequest()}
            className="h-9 px-4 font-pixel text-xs border border-[#ef4444] text-[#ef4444] bg-[#ef4444]/10 rounded-[2px]"
          >
            CANCEL
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void controller.sendRequest()}
            className="h-9 px-4 font-pixel text-xs border border-[#22c55e] text-[#22c55e] bg-[#22c55e]/10 hover:bg-[#22c55e]/20 rounded-[2px]"
          >
            SEND
          </button>
        )}

        <div className="flex items-center gap-1">
          <select
            aria-label="Save to collection"
            value={saveColId}
            onChange={(e) => setSaveColId(e.target.value)}
            className="h-9 px-2 text-xs font-mono-code border border-[var(--rb-border)] bg-[var(--rb-surface-alt)] rounded-[2px] outline-none"
          >
            <option value="">Ungrouped</option>
            {snapshot.storage.collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void controller.saveCurrentRequest(saveColId || null)}
            className="h-9 px-3 font-pixel text-[11px] border border-[var(--rb-border)] bg-[var(--rb-surface-alt)] hover:border-[var(--rb-ink)] rounded-[2px]"
          >
            SAVE
          </button>
        </div>
      </div>

      {/* Unresolved {{env}} warning strip */}
      {snapshot.unresolvedEnvTokens.length > 0 && (
        <div className="px-3 py-1.5 border-b border-[var(--rb-border)] bg-[#f59e0b]/10 flex items-center gap-2 flex-wrap">
          <span className="font-pixel text-[10px] text-[#f59e0b]">UNRESOLVED ENV:</span>
          {snapshot.unresolvedEnvTokens.map((issue) => (
            <span
              key={`${issue.location}-${issue.token}`}
              className="px-1.5 py-0.5 text-[11px] font-mono-code border border-[#f59e0b]/50 text-[#f59e0b] rounded-[2px]"
            >
              {`{{${issue.token}}}`} ({issue.location})
            </span>
          ))}
        </div>
      )}

      {/* Sub-tabs */}
      <div className="px-3 pt-2 flex items-center gap-1 border-b border-[var(--rb-border)] bg-[var(--rb-surface-alt)]">
        {(
          [
            ['params', `PARAMS (${draft.queryParams.length})`],
            ['headers', `HEADERS (${draft.headers.length})`],
            ['body', `BODY (${draft.body.mode.toUpperCase()})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveSubTab(id)}
            className={`px-3 py-1.5 text-[10px] font-pixel border-t border-l border-r rounded-t-[2px] -mb-px ${
              activeSubTab === id
                ? 'border-[var(--rb-border)] bg-[var(--rb-surface)] text-[var(--rb-ink)]'
                : 'border-transparent text-[var(--rb-muted)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Sub-tab Body */}
      <div className="p-3 max-h-64 overflow-y-auto">
        {activeSubTab === 'params' && (
          <KeyValueEditor
            items={draft.queryParams}
            keyPlaceholder="param"
            valuePlaceholder="value or {{env}}"
            onChange={(queryParams) => controller.updateDraft({ ...draft, queryParams })}
          />
        )}

        {activeSubTab === 'headers' && (
          <KeyValueEditor
            items={draft.headers}
            keyPlaceholder="Header-Name"
            valuePlaceholder="value or {{token}}"
            onChange={(headers) => controller.updateDraft({ ...draft, headers })}
          />
        )}

        {activeSubTab === 'body' && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1">
              {BODY_MODES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() =>
                    controller.updateDraft({ ...draft, body: { ...draft.body, mode } })
                  }
                  className={`px-2 py-1 text-[10px] font-pixel border rounded-[2px] ${
                    draft.body.mode === mode
                      ? 'border-[var(--rb-ink)] bg-[var(--rb-surface-alt)] text-[var(--rb-ink)]'
                      : 'border-[var(--rb-border)] text-[var(--rb-muted)]'
                  }`}
                >
                  {mode.toUpperCase()}
                </button>
              ))}
            </div>

            {draft.body.mode === 'none' && (
              <div className="p-4 border border-[var(--rb-border)] bg-bayer-dots rounded-[2px] text-center text-xs font-mono-code text-[var(--rb-muted)]">
                No request body will be sent.
              </div>
            )}

            {(draft.body.mode === 'json' || draft.body.mode === 'raw') && (
              <textarea
                rows={6}
                value={draft.body.raw}
                onChange={(e) =>
                  controller.updateDraft({
                    ...draft,
                    body: { ...draft.body, raw: e.target.value },
                  })
                }
                placeholder={
                  draft.body.mode === 'json' ? '{\n  "key": "value"\n}' : 'Raw request payload...'
                }
                className="w-full p-2.5 text-xs font-mono-code border border-[var(--rb-border)] bg-[var(--rb-bg)] text-[var(--rb-ink)] rounded-[2px] outline-none focus:border-[var(--rb-ink)]"
              />
            )}

            {draft.body.mode === 'form' && (
              <KeyValueEditor
                items={draft.body.form}
                keyPlaceholder="field"
                valuePlaceholder="value"
                onChange={(form) =>
                  controller.updateDraft({ ...draft, body: { ...draft.body, form } })
                }
              />
            )}
          </div>
        )}
      </div>
    </section>
  );
}
