import { useState } from 'react';

interface CurlModalProps {
  readonly mode: 'import' | 'export';
  readonly initialText?: string;
  readonly onClose: () => void;
  readonly onImport?: (curl: string) => readonly string[];
}

export function CurlModal({ mode, initialText = '', onClose, onImport }: CurlModalProps) {
  const [text, setText] = useState(initialText);
  const [warnings, setWarnings] = useState<readonly string[]>([]);
  const [copied, setCopied] = useState(false);

  function handleImportClick() {
    if (!onImport || !text.trim()) return;
    const nextWarnings = onImport(text);
    if (nextWarnings.length === 0) {
      onClose();
    } else {
      setWarnings(nextWarnings);
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // Clipboard fallback ignored
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl border border-[var(--rb-border)] bg-[var(--rb-surface)] rounded-[2px] flex flex-col">
        <div className="px-4 py-2.5 border-b border-[var(--rb-border)] bg-[var(--rb-surface-alt)] flex items-center justify-between">
          <span className="font-pixel text-xs">
            {mode === 'import' ? 'IMPORT cURL COMMAND' : 'EXPORT cURL COMMAND'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="font-pixel text-xs text-[var(--rb-muted)] hover:text-[var(--rb-ink)]"
          >
            [ESC]
          </button>
        </div>

        <div className="p-4 flex flex-col gap-3">
          <textarea
            rows={8}
            value={text}
            readOnly={mode === 'export'}
            onChange={(e) => setText(e.target.value)}
            placeholder="curl -X POST 'https://api.example.com/v1/items' -H 'Content-Type: application/json' -d '{}'"
            className="w-full p-3 text-xs font-mono-code border border-[var(--rb-border)] bg-[var(--rb-bg)] text-[var(--rb-ink)] rounded-[2px] outline-none"
          />

          {warnings.length > 0 && (
            <div className="p-2.5 border border-[#f59e0b] bg-[#f59e0b]/10 rounded-[2px] text-xs font-mono-code text-[#f59e0b]">
              {warnings.map((w, i) => (
                <div key={i}>• {w}</div>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 font-pixel text-[10px] border border-[var(--rb-border)] rounded-[2px]"
            >
              CLOSE
            </button>
            {mode === 'import' ? (
              <button
                type="button"
                onClick={handleImportClick}
                className="px-3 py-1.5 font-pixel text-[10px] border border-[#22c55e] text-[#22c55e] bg-[#22c55e]/10 rounded-[2px]"
              >
                IMPORT REQUEST
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="px-3 py-1.5 font-pixel text-[10px] border border-[#38bdf8] text-[#38bdf8] bg-[#38bdf8]/10 rounded-[2px]"
              >
                {copied ? 'COPIED!' : 'COPY TO CLIPBOARD'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
