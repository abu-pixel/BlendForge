import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { KEYMAP_KEYS } from '../data/presets';
import { AddonKeymap, AddonOperator, AddonPreferencesConfig } from '../types/addon';

interface KeymapsPrefsEditorProps {
  keymaps: AddonKeymap[];
  operators: AddonOperator[];
  preferences: AddonPreferencesConfig;
  onChangeKeymaps: (kms: AddonKeymap[]) => void;
  onChangePreferences: (prefs: AddonPreferencesConfig) => void;
}

export const KeymapsPrefsEditor: React.FC<KeymapsPrefsEditorProps> = ({
  keymaps,
  operators,
  preferences,
  onChangeKeymaps,
  onChangePreferences,
}) => {
  const addKeymap = () => {
    if (operators.length === 0) return;
    const km: AddonKeymap = {
      id: `km_${Date.now()}`,
      operatorId: operators[0].id,
      key: 'B',
      ctrl: true,
      shift: true,
      alt: false,
      spaceType: 'VIEW_3D',
    };
    onChangeKeymaps([...keymaps, km]);
  };

  const updateKeymap = (id: string, patch: Partial<AddonKeymap>) => {
    onChangeKeymaps(keymaps.map((k) => (k.id === id ? { ...k, ...patch } : k)));
  };

  const removeKeymap = (id: string) => {
    onChangeKeymaps(keymaps.filter((k) => k.id !== id));
  };

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-[#2D3036]">
        <h1 className="text-xl font-semibold text-[#F3F4F6]">05. Keymaps & Add-on Preferences</h1>
        <p className="mt-1 text-sm text-[#9CA3AF]">
          Bind keyboard shortcuts in <span className="font-mono text-[#D1D5DB]">window_manager.keyconfigs.addon</span> and configure user preferences.
        </p>
      </div>

      {/* Keymap Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#F3F4F6]">Keyboard Shortcuts</h2>
            <p className="text-xs text-[#9CA3AF]">
              Automatically registered on add-on enable and cleanly removed on disable.
            </p>
          </div>
          <button
            type="button"
            disabled={operators.length === 0}
            onClick={addKeymap}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#2D3036] bg-[#18191C] text-[#F3F4F6] hover:border-[#E87D0D] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#E87D0D]" />
            Add Shortcut
          </button>
        </div>

        {keymaps.length === 0 ? (
          <div className="p-6 rounded-lg border border-dashed border-[#2D3036] bg-[#18191C] text-center text-xs text-[#9CA3AF]">
            No keyboard shortcuts assigned. Click "Add Shortcut" to bind an operator to a hotkey.
          </div>
        ) : (
          <div className="space-y-2.5">
            {keymaps.map((km) => (
              <div
                key={km.id}
                className="p-3.5 rounded-lg border border-[#2D3036] bg-[#18191C] flex flex-wrap items-center gap-3"
              >
                <select
                  value={km.operatorId}
                  onChange={(e) => updateKeymap(km.id, { operatorId: e.target.value })}
                  className="px-2.5 py-1.5 text-xs rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] min-w-[180px]"
                >
                  {operators.map((op) => (
                    <option key={op.id} value={op.id}>
                      {op.label} ({op.idname})
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-2 text-xs text-[#D1D5DB]">
                  {(['ctrl', 'shift', 'alt'] as const).map((mod) => (
                    <label
                      key={mod}
                      className={`px-2 py-1 rounded border text-xs font-mono cursor-pointer select-none ${
                        km[mod]
                          ? 'border-[#E87D0D] bg-[#E87D0D]/15 text-[#F3F4F6]'
                          : 'border-[#2D3036] bg-[#141517] text-[#9CA3AF]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={km[mod]}
                        onChange={(e) => updateKeymap(km.id, { [mod]: e.target.checked })}
                        className="sr-only"
                      />
                      {mod.toUpperCase()}
                    </label>
                  ))}
                </div>

                <select
                  value={km.key}
                  onChange={(e) => updateKeymap(km.id, { key: e.target.value })}
                  className="px-2.5 py-1.5 text-xs font-mono rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6]"
                >
                  {KEYMAP_KEYS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>

                <select
                  value={km.spaceType}
                  onChange={(e) =>
                    updateKeymap(km.id, { spaceType: e.target.value as AddonKeymap['spaceType'] })
                  }
                  className="px-2.5 py-1.5 text-xs font-mono rounded bg-[#141517] border border-[#2D3036] text-[#D1D5DB]"
                >
                  <option value="VIEW_3D">VIEW_3D</option>
                  <option value="NODE_EDITOR">NODE_EDITOR</option>
                  <option value="EMPTY">Global Window</option>
                </select>

                <button
                  type="button"
                  onClick={() => removeKeymap(km.id)}
                  className="ml-auto p-1.5 text-[#6B7280] hover:text-red-400 cursor-pointer"
                  title="Remove shortcut"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* AddonPreferences Section */}
      <section className="pt-6 border-t border-[#2D3036] space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#F3F4F6]">AddonPreferences Class</h2>
            <p className="text-xs text-[#9CA3AF]">
              Expose persistent settings inside Blender Edit &gt; Preferences &gt; Add-ons.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#F3F4F6] cursor-pointer">
            <input
              type="checkbox"
              checked={preferences.enabled}
              onChange={(e) =>
                onChangePreferences({ ...preferences, enabled: e.target.checked })
              }
              className="accent-[#E87D0D]"
            />
            Generate Preferences UI
          </label>
        </div>

        {preferences.enabled && (
          <div className="p-4 rounded-lg border border-[#2D3036] bg-[#18191C] space-y-4">
            <div>
              <label className="block text-xs text-[#9CA3AF] mb-1">
                Default Export Folder Property
              </label>
              <input
                type="text"
                value={preferences.defaultExportPath}
                onChange={(e) =>
                  onChangePreferences({ ...preferences, defaultExportPath: e.target.value })
                }
                className="w-full px-3 py-1.5 text-sm font-mono rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6]"
              />
            </div>

            <div className="flex flex-wrap gap-6 text-xs text-[#D1D5DB]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.autoApplyModifiers}
                  onChange={(e) =>
                    onChangePreferences({ ...preferences, autoApplyModifiers: e.target.checked })
                  }
                  className="accent-[#E87D0D]"
                />
                Auto Apply Modifiers default
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.showAdvancedTools}
                  onChange={(e) =>
                    onChangePreferences({ ...preferences, showAdvancedTools: e.target.checked })
                  }
                  className="accent-[#E87D0D]"
                />
                Show Advanced Options default
              </label>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
