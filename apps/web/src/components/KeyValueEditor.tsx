import type { KeyValuePair } from '@reqbit/contracts';

interface KeyValueEditorProps {
  readonly items: readonly KeyValuePair[];
  readonly keyPlaceholder?: string;
  readonly valuePlaceholder?: string;
  readonly onChange: (next: readonly KeyValuePair[]) => void;
}

export function KeyValueEditor({
  items,
  keyPlaceholder = 'Key',
  valuePlaceholder = 'Value',
  onChange,
}: KeyValueEditorProps) {
  function updateRow(id: string, patch: Partial<KeyValuePair>) {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function removeRow(id: string) {
    onChange(items.filter((item) => item.id !== id));
  }

  function addRow() {
    onChange([
      ...items,
      {
        id: `kv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        key: '',
        value: '',
        enabled: true,
      },
    ]);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="border border-[var(--rb-border)] rounded-[2px] overflow-hidden">
        {items.length === 0 ? (
          <div className="p-4 text-xs text-[var(--rb-muted)] bg-bayer-dots text-center font-mono-code">
            No entries yet. Click + ADD ROW to insert one.
          </div>
        ) : (
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--rb-border)] bg-[var(--rb-surface-alt)] text-[var(--rb-muted)] font-pixel text-[10px]">
                <th className="w-8 p-2 text-center">ON</th>
                <th className="p-2 text-left">KEY</th>
                <th className="p-2 text-left">VALUE</th>
                <th className="w-10 p-2 text-center">DEL</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={row.id} className="border-b border-[var(--rb-border)] last:border-b-0">
                  <td className="p-1.5 text-center">
                    <input
                      type="checkbox"
                      checked={row.enabled}
                      onChange={(e) => updateRow(row.id, { enabled: e.target.checked })}
                      className="accent-[#22c55e] cursor-pointer"
                    />
                  </td>
                  <td className="p-1.5 border-l border-[var(--rb-border)]">
                    <input
                      type="text"
                      value={row.key}
                      placeholder={keyPlaceholder}
                      onChange={(e) => updateRow(row.id, { key: e.target.value })}
                      className="w-full bg-transparent outline-none font-mono-code text-[var(--rb-ink)]"
                    />
                  </td>
                  <td className="p-1.5 border-l border-[var(--rb-border)]">
                    <input
                      type="text"
                      value={row.value}
                      placeholder={valuePlaceholder}
                      onChange={(e) => updateRow(row.id, { value: e.target.value })}
                      className="w-full bg-transparent outline-none font-mono-code text-[var(--rb-ink)]"
                    />
                  </td>
                  <td className="p-1.5 border-l border-[var(--rb-border)] text-center">
                    <button
                      type="button"
                      onClick={() => removeRow(row.id)}
                      className="text-[var(--rb-muted)] hover:text-[#ef4444] font-pixel text-[10px]"
                    >
                      X
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div>
        <button
          type="button"
          onClick={addRow}
          className="px-2.5 py-1 border border-[var(--rb-border)] bg-[var(--rb-surface-alt)] hover:border-[var(--rb-ink)] rounded-[2px] font-pixel text-[10px]"
        >
          + ADD ROW
        </button>
      </div>
    </div>
  );
}
