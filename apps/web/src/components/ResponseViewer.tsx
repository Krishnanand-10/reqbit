import { useMemo, useState } from 'react';
import type { WorkbenchSnapshot } from '@reqbit/contracts';
import { getStatusBadgeClass } from '../types.js';

interface ResponseViewerProps {
  readonly snapshot: WorkbenchSnapshot;
}

function tryFormatJson(raw: string): { readonly formatted: string; readonly isJson: boolean } {
  try {
    const parsed: unknown = JSON.parse(raw);
    return { formatted: JSON.stringify(parsed, null, 2), isJson: true };
  } catch {
    return { formatted: raw, isJson: false };
  }
}

export function ResponseViewer({ snapshot }: ResponseViewerProps) {
  const [viewTab, setViewTab] = useState<'body' | 'headers'>('body');
  const [prettyJson, setPrettyJson] = useState(true);

  const response = snapshot.activeResponse;
  const recentLatencies = useMemo(
    () =>
      snapshot.storage.history
        .slice(0, 14)
        .reverse()
        .map((h) => h.response?.telemetry.durationMs ?? 0),
    [snapshot.storage.history],
  );
  const maxLatency = Math.max(1, ...recentLatencies);

  if (snapshot.isSending) {
    return (
      <section className="flex-1 p-6 bg-bayer-dots flex items-center justify-center">
        <div className="px-6 py-4 border border-[#38bdf8] bg-[var(--rb-surface)] rounded-[2px] text-center">
          <p className="font-pixel text-xs text-[#38bdf8]">DISPATCHING REQUEST...</p>
        </div>
      </section>
    );
  }

  if (snapshot.lastError && !response) {
    return (
      <section className="flex-1 p-6 bg-bayer-dots flex items-center justify-center">
        <div className="max-w-lg w-full p-4 border border-[#ef4444] bg-[var(--rb-surface)] rounded-[2px]">
          <p className="font-pixel text-xs text-[#ef4444] mb-2">NETWORK / TRANSPORT ERROR</p>
          <p className="text-xs font-mono-code text-[var(--rb-ink)]">{snapshot.lastError}</p>
        </div>
      </section>
    );
  }

  if (!response) {
    return (
      <section className="flex-1 p-6 bg-bayer-dots flex items-center justify-center">
        <div className="p-6 border border-[var(--rb-border)] bg-[var(--rb-surface)] rounded-[2px] text-center max-w-md">
          <p className="font-pixel text-xs text-[var(--rb-ink)] mb-2">READY TO SEND</p>
          <p className="text-xs font-mono-code text-[var(--rb-muted)]">
            Hit SEND to execute the request, or IMPORT cURL from the top bar.
          </p>
        </div>
      </section>
    );
  }

  const { formatted, isJson } = tryFormatJson(response.bodyText);

  return (
    <section className="flex-1 flex flex-col overflow-hidden bg-[var(--rb-bg)]">
      {/* Status + Telemetry + Sparkline Bar */}
      <div className="px-3 py-2 border-b border-[var(--rb-border)] bg-[var(--rb-surface)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`px-2 py-0.5 font-pixel text-xs border rounded-[2px] ${getStatusBadgeClass(
              response.status,
            )}`}
          >
            {response.status} {response.statusText}
          </span>
          <span className="text-xs font-mono-code text-[var(--rb-muted)]">
            {response.telemetry.durationMs} ms
          </span>
          <span className="text-xs font-mono-code text-[var(--rb-muted)]">
            {response.telemetry.sizeBytes} B
          </span>
        </div>

        {/* Bayer-dithered latency sparkline */}
        {recentLatencies.length > 0 && (
          <div
            className="flex items-end gap-0.5 h-5 px-1.5 py-0.5 border border-[var(--rb-border)] bg-bayer-dots rounded-[2px]"
            title="Recent response latencies (ms)"
          >
            {recentLatencies.map((ms, idx) => {
              const heightPct = Math.max(15, Math.round((ms / maxLatency) * 100));
              return (
                <div
                  key={idx}
                  style={{ height: `${heightPct}%` }}
                  className="w-1.5 bg-[#22c55e]"
                  title={`${ms}ms`}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Viewer Tabs */}
      <div className="px-3 pt-2 flex items-center justify-between border-b border-[var(--rb-border)] bg-[var(--rb-surface-alt)]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setViewTab('body')}
            className={`px-3 py-1.5 text-[10px] font-pixel border-t border-l border-r rounded-t-[2px] -mb-px ${
              viewTab === 'body'
                ? 'border-[var(--rb-border)] bg-[var(--rb-bg)] text-[var(--rb-ink)]'
                : 'border-transparent text-[var(--rb-muted)]'
            }`}
          >
            BODY
          </button>
          <button
            type="button"
            onClick={() => setViewTab('headers')}
            className={`px-3 py-1.5 text-[10px] font-pixel border-t border-l border-r rounded-t-[2px] -mb-px ${
              viewTab === 'headers'
                ? 'border-[var(--rb-border)] bg-[var(--rb-bg)] text-[var(--rb-ink)]'
                : 'border-transparent text-[var(--rb-muted)]'
            }`}
          >
            HEADERS ({response.headers.length})
          </button>
        </div>

        {viewTab === 'body' && isJson && (
          <button
            type="button"
            onClick={() => setPrettyJson((v) => !v)}
            className="mb-1 px-2 py-0.5 text-[10px] font-pixel border border-[var(--rb-border)] bg-[var(--rb-surface)] rounded-[2px]"
          >
            {prettyJson ? 'RAW' : 'PRETTY JSON'}
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-3">
        {viewTab === 'body' ? (
          <pre className="text-xs font-mono-code whitespace-pre-wrap break-words text-[var(--rb-ink)] leading-relaxed">
            {prettyJson && isJson ? formatted : response.bodyText || '(empty body)'}
          </pre>
        ) : (
          <div className="border border-[var(--rb-border)] rounded-[2px] overflow-hidden">
            <table className="w-full border-collapse text-xs font-mono-code">
              <tbody>
                {response.headers.map((h) => (
                  <tr key={h.id} className="border-b border-[var(--rb-border)] last:border-b-0">
                    <td className="p-2 w-1/3 bg-[var(--rb-surface)] text-[var(--rb-muted)] border-r border-[var(--rb-border)]">
                      {h.key}
                    </td>
                    <td className="p-2 text-[var(--rb-ink)] break-all">{h.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
