import type { WorkbenchSnapshot } from '@reqbit/contracts';
import type { WorkbenchAppController } from '../types.js';

interface DiffViewProps {
  readonly snapshot: WorkbenchSnapshot;
  readonly controller: WorkbenchAppController;
}

export function DiffView({ snapshot, controller }: DiffViewProps) {
  const validHistory = snapshot.storage.history.filter((h) => h.response !== null);
  const [leftId, rightId] = snapshot.diffPair;
  const diff = snapshot.activeDiff;

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[var(--rb-bg)]">
      <div className="p-3 border-b border-[var(--rb-border)] bg-[var(--rb-surface)] flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="font-pixel text-[10px] text-[var(--rb-muted)]">LEFT (A):</span>
          <select
            value={leftId ?? ''}
            onChange={(e) => controller.selectDiffPair(e.target.value || null, rightId)}
            className="h-8 px-2 text-xs font-mono-code border border-[var(--rb-border)] bg-[var(--rb-bg)] rounded-[2px]"
          >
            <option value="">Select response...</option>
            {validHistory.map((h) => (
              <option key={h.id} value={h.id}>
                {h.request.method} {h.request.url} ({h.response?.status})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-pixel text-[10px] text-[var(--rb-muted)]">RIGHT (B):</span>
          <select
            value={rightId ?? ''}
            onChange={(e) => controller.selectDiffPair(leftId, e.target.value || null)}
            className="h-8 px-2 text-xs font-mono-code border border-[var(--rb-border)] bg-[var(--rb-bg)] rounded-[2px]"
          >
            <option value="">Select response...</option>
            {validHistory.map((h) => (
              <option key={h.id} value={h.id}>
                {h.request.method} {h.request.url} ({h.response?.status})
              </option>
            ))}
          </select>
        </div>
      </div>

      {!diff ? (
        <div className="flex-1 p-6 bg-bayer-dots flex items-center justify-center">
          <div className="p-6 border border-[var(--rb-border)] bg-[var(--rb-surface)] rounded-[2px] text-center">
            <p className="font-pixel text-xs mb-1">RESPONSE DIFF ENGINE</p>
            <p className="text-xs font-mono-code text-[var(--rb-muted)]">
              Execute at least two requests and select Left (A) and Right (B) above.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-auto p-3 flex flex-col gap-3">
          <div className="p-2.5 border border-[var(--rb-border)] bg-[var(--rb-surface)] rounded-[2px] flex flex-wrap items-center gap-4 text-xs font-mono-code">
            <span className="font-pixel text-[10px] text-[#38bdf8]">
              {diff.isJsonStructured ? 'JSON CANONICAL' : 'RAW TEXT'}
            </span>
            <span>
              STATUS: {diff.summary.statusLeft} {'->'} {diff.summary.statusRight}
            </span>
            <span>DELTA TIME: {diff.summary.durationDeltaMs} ms</span>
            <span>DELTA SIZE: {diff.summary.sizeDeltaBytes} B</span>
            <span className="text-[#22c55e]">+{diff.summary.addedLines}</span>
            <span className="text-[#ef4444]">-{diff.summary.removedLines}</span>
          </div>

          <div className="border border-[var(--rb-border)] bg-[var(--rb-surface)] rounded-[2px] overflow-hidden">
            <div className="px-3 py-1.5 border-b border-[var(--rb-border)] bg-[var(--rb-surface-alt)] font-pixel text-[10px]">
              BODY DIFF
            </div>
            <div className="font-mono-code text-xs">
              {diff.bodyLines.map((line, idx) => {
                const rowClass =
                  line.kind === 'added'
                    ? 'bg-[#22c55e]/15 text-[#22c55e]'
                    : line.kind === 'removed'
                      ? 'bg-[#ef4444]/15 text-[#ef4444]'
                      : 'text-[var(--rb-ink)]';
                const prefix = line.kind === 'added' ? '+' : line.kind === 'removed' ? '-' : ' ';
                return (
                  <div key={idx} className={`px-3 py-0.5 flex gap-3 ${rowClass}`}>
                    <span className="w-8 text-right text-[var(--rb-muted)] select-none">
                      {line.lineNumberLeft ?? ''}
                    </span>
                    <span className="w-8 text-right text-[var(--rb-muted)] select-none">
                      {line.lineNumberRight ?? ''}
                    </span>
                    <span className="select-none">{prefix}</span>
                    <span className="whitespace-pre-wrap break-all">{line.content}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
