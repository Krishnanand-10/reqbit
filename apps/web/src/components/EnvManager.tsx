import { useState } from 'react';
import type { EnvProfile, WorkbenchSnapshot } from '@reqbit/contracts';
import type { WorkbenchAppController } from '../types.js';
import { KeyValueEditor } from './KeyValueEditor.js';

interface EnvManagerProps {
  readonly snapshot: WorkbenchSnapshot;
  readonly controller: WorkbenchAppController;
}

export function EnvManager({ snapshot, controller }: EnvManagerProps) {
  const [newProfileName, setNewProfileName] = useState('');
  const [selectedId, setSelectedId] = useState<string>(
    snapshot.storage.activeEnvId ?? snapshot.storage.envProfiles[0]?.id ?? '',
  );

  const selectedProfile =
    snapshot.storage.envProfiles.find((p) => p.id === selectedId) ??
    snapshot.storage.envProfiles[0] ??
    null;

  async function handleCreateProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!newProfileName.trim()) return;
    const profile: EnvProfile = {
      id: `env-${Date.now()}`,
      name: newProfileName.trim(),
      variables: [],
    };
    await controller.saveEnvProfile(profile);
    setSelectedId(profile.id);
    setNewProfileName('');
  }

  return (
    <div className="flex-1 flex overflow-hidden bg-[var(--rb-bg)]">
      <div className="w-64 border-r border-[var(--rb-border)] bg-[var(--rb-surface)] p-3 flex flex-col gap-3">
        <form onSubmit={(e) => void handleCreateProfile(e)} className="flex gap-1.5">
          <input
            type="text"
            value={newProfileName}
            onChange={(e) => setNewProfileName(e.target.value)}
            placeholder="New env..."
            className="flex-1 min-w-0 px-2 py-1 text-xs font-mono-code border border-[var(--rb-border)] bg-[var(--rb-bg)] rounded-[2px] outline-none"
          />
          <button
            type="submit"
            className="px-2 py-1 text-[10px] font-pixel border border-[var(--rb-border)] bg-[var(--rb-surface-alt)] rounded-[2px]"
          >
            +ENV
          </button>
        </form>

        <div className="flex flex-col gap-1">
          {snapshot.storage.envProfiles.map((env) => (
            <div
              key={env.id}
              className={`px-2.5 py-1.5 border rounded-[2px] flex items-center justify-between ${
                selectedProfile?.id === env.id
                  ? 'border-[var(--rb-ink)] bg-[var(--rb-surface-alt)]'
                  : 'border-[var(--rb-border)]'
              }`}
            >
              <button
                type="button"
                onClick={() => setSelectedId(env.id)}
                className="flex-1 text-left text-xs font-mono-code truncate"
              >
                {env.name}
                {snapshot.storage.activeEnvId === env.id && (
                  <span className="ml-2 font-pixel text-[9px] text-[#22c55e]">ACTIVE</span>
                )}
              </button>
              <button
                type="button"
                onClick={() => void controller.deleteEnvProfile(env.id)}
                className="text-[10px] font-pixel text-[var(--rb-muted)] hover:text-[#ef4444]"
              >
                X
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 p-4 overflow-y-auto">
        {!selectedProfile ? (
          <div className="p-6 border border-[var(--rb-border)] bg-bayer-dots rounded-[2px] text-center">
            <p className="font-pixel text-xs text-[var(--rb-muted)]">NO ENV PROFILE SELECTED</p>
          </div>
        ) : (
          <div className="max-w-3xl flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-pixel text-xs">ENV: {selectedProfile.name}</h2>
              <button
                type="button"
                onClick={() => void controller.setActiveEnv(selectedProfile.id)}
                className="px-3 py-1 text-[10px] font-pixel border border-[#22c55e] text-[#22c55e] rounded-[2px]"
              >
                SET ACTIVE
              </button>
            </div>
            <KeyValueEditor
              items={selectedProfile.variables}
              keyPlaceholder="baseUrl"
              valuePlaceholder="https://api.example.com"
              onChange={(variables) =>
                void controller.saveEnvProfile({ ...selectedProfile, variables })
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}
