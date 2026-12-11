import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { AddonProperty, EnumItem, PropSubtype, PropType } from '../types/addon';
import { sanitizeIdentifier } from '../utils/codeGenerator';

interface PropertiesEditorProps {
  properties: AddonProperty[];
  onChange: (props: AddonProperty[]) => void;
}

const PROP_TYPES: { id: PropType; label: string; bpyName: string }[] = [
  { id: 'FLOAT', label: 'Float', bpyName: 'FloatProperty' },
  { id: 'INT', label: 'Integer', bpyName: 'IntProperty' },
  { id: 'BOOL', label: 'Boolean', bpyName: 'BoolProperty' },
  { id: 'STRING', label: 'String / Path', bpyName: 'StringProperty' },
  { id: 'ENUM', label: 'Enum Dropdown', bpyName: 'EnumProperty' },
  { id: 'COLOR', label: 'Color RGB', bpyName: 'FloatVectorProperty' },
];

export const PropertiesEditor: React.FC<PropertiesEditorProps> = ({ properties, onChange }) => {
  const [selectedId, setSelectedId] = useState<string>(properties[0]?.id ?? '');

  const activeProp = properties.find((p) => p.id === selectedId) ?? properties[0];

  const handleAdd = (type: PropType) => {
    const idx = properties.length + 1;
    const baseName = `${type.toLowerCase()}_param_${idx}`;
    const defaults: Record<PropType, AddonProperty['defaultValue']> = {
      FLOAT: 0.5,
      INT: 2,
      BOOL: true,
      STRING: 'Value',
      ENUM: 'OPTION_A',
      COLOR: [0.91, 0.49, 0.05],
    };

    const newProp: AddonProperty = {
      id: `prop_${Date.now()}_${idx}`,
      name: baseName,
      label: `${type.charAt(0) + type.slice(1).toLowerCase()} ${idx}`,
      description: 'Custom scene property',
      type,
      subtype: type === 'COLOR' ? 'COLOR' : type === 'FLOAT' ? 'FACTOR' : 'NONE',
      defaultValue: defaults[type],
      min: type === 'FLOAT' ? 0 : type === 'INT' ? 0 : undefined,
      max: type === 'FLOAT' ? 1 : type === 'INT' ? 10 : undefined,
      step: type === 'FLOAT' ? 0.05 : 1,
      enumItems:
        type === 'ENUM'
          ? [
              { identifier: 'OPTION_A', name: 'Option A', description: 'First choice' },
              { identifier: 'OPTION_B', name: 'Option B', description: 'Second choice' },
            ]
          : undefined,
    };

    onChange([...properties, newProp]);
    setSelectedId(newProp.id);
  };

  const updateProp = (updated: AddonProperty) => {
    onChange(properties.map((p) => (p.id === updated.id ? updated : p)));
  };

  const deleteProp = (id: string) => {
    const remaining = properties.filter((p) => p.id !== id);
    onChange(remaining);
    if (selectedId === id) {
      setSelectedId(remaining[0]?.id ?? '');
    }
  };

  const updateEnumItem = (idx: number, patch: Partial<EnumItem>) => {
    if (!activeProp) return;
    const items = [...(activeProp.enumItems ?? [])];
    items[idx] = { ...items[idx], ...patch };
    updateProp({ ...activeProp, enumItems: items });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#2D3036]">
        <div>
          <h1 className="text-xl font-semibold text-[#F3F4F6]">02. Scene Properties</h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Define typed <span className="font-mono text-[#D1D5DB]">bpy.props</span> bound to{' '}
            <span className="font-mono text-[#D1D5DB]">context.scene.addon_props</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PROP_TYPES.map((pt) => (
            <button
              key={pt.id}
              type="button"
              onClick={() => handleAdd(pt.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#2D3036] bg-[#18191C] text-[#D1D5DB] hover:border-[#E87D0D] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3 h-3 text-[#E87D0D]" />
              {pt.label}
            </button>
          ))}
        </div>
      </div>

      {properties.length === 0 ? (
        <div className="p-8 rounded-lg border border-dashed border-[#2D3036] bg-[#18191C] text-center">
          <p className="text-sm text-[#D1D5DB] font-medium">No properties defined yet</p>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            Add a Float, Integer, Boolean, String, Enum, or Color property above to expose parameters in your N-Panel.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Property List */}
          <div className="lg:col-span-5 space-y-1.5">
            {properties.map((p) => {
              const isSelected = activeProp?.id === p.id;
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-md border transition-colors ${
                    isSelected
                      ? 'border-[#E87D0D] bg-[#232529]'
                      : 'border-[#2D3036] bg-[#18191C] hover:border-[#3F444D]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(p.id)}
                    className="flex-1 text-left min-w-0 cursor-pointer"
                  >
                    <div className="text-sm font-medium text-[#F3F4F6] truncate">{p.label}</div>
                    <div className="mt-0.5 text-xs text-[#9CA3AF] font-mono truncate">
                      {p.name} · {p.type}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteProp(p.id)}
                    title="Delete property"
                    className="p-1.5 text-[#6B7280] hover:text-red-400 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Active Property Inspector */}
          {activeProp && (
            <div className="lg:col-span-7 p-5 rounded-lg border border-[#2D3036] bg-[#18191C] space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#2D3036]">
                <span className="text-xs font-semibold text-[#D1D5DB]">
                  Property Configuration
                </span>
                <span className="text-xs font-mono text-[#9CA3AF]">
                  {PROP_TYPES.find((t) => t.id === activeProp.type)?.bpyName}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1">UI Label</label>
                  <input
                    type="text"
                    value={activeProp.label}
                    onChange={(e) => updateProp({ ...activeProp, label: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1">Python Identifier</label>
                  <input
                    type="text"
                    value={activeProp.name}
                    onChange={(e) =>
                      updateProp({
                        ...activeProp,
                        name: sanitizeIdentifier(e.target.value, 'prop'),
                      })
                    }
                    className="w-full px-3 py-1.5 text-sm font-mono rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1">Tooltip Description</label>
                <input
                  type="text"
                  value={activeProp.description}
                  onChange={(e) => updateProp({ ...activeProp, description: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
                />
              </div>

              {(activeProp.type === 'FLOAT' || activeProp.type === 'INT') && (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-[#9CA3AF] mb-1">Default</label>
                    <input
                      type="number"
                      step={activeProp.type === 'FLOAT' ? 0.05 : 1}
                      value={Number(activeProp.defaultValue)}
                      onChange={(e) =>
                        updateProp({
                          ...activeProp,
                          defaultValue:
                            activeProp.type === 'INT'
                              ? parseInt(e.target.value || '0', 10)
                              : parseFloat(e.target.value || '0'),
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-sm font-mono rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9CA3AF] mb-1">Min</label>
                    <input
                      type="number"
                      value={activeProp.min ?? 0}
                      onChange={(e) =>
                        updateProp({ ...activeProp, min: parseFloat(e.target.value || '0') })
                      }
                      className="w-full px-2.5 py-1.5 text-sm font-mono rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9CA3AF] mb-1">Max</label>
                    <input
                      type="number"
                      value={activeProp.max ?? 10}
                      onChange={(e) =>
                        updateProp({ ...activeProp, max: parseFloat(e.target.value || '1') })
                      }
                      className="w-full px-2.5 py-1.5 text-sm font-mono rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
                    />
                  </div>
                </div>
              )}

              {activeProp.type === 'FLOAT' && (
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1">Unit Subtype</label>
                  <select
                    value={activeProp.subtype}
                    onChange={(e) => updateProp({ ...activeProp, subtype: e.target.value as PropSubtype })}
                    className="w-full px-3 py-1.5 text-sm font-mono rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
                  >
                    <option value="NONE">NONE</option>
                    <option value="FACTOR">FACTOR (0.0 – 1.0 slider)</option>
                    <option value="PERCENTAGE">PERCENTAGE (%)</option>
                    <option value="DISTANCE">DISTANCE (meters)</option>
                    <option value="ANGLE">ANGLE (degrees/radians)</option>
                  </select>
                </div>
              )}

              {activeProp.type === 'BOOL' && (
                <label className="flex items-center gap-2.5 text-sm text-[#D1D5DB] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(activeProp.defaultValue)}
                    onChange={(e) => updateProp({ ...activeProp, defaultValue: e.target.checked })}
                    className="rounded border-[#2D3036] bg-[#141517] accent-[#E87D0D]"
                  />
                  Enabled by default
                </label>
              )}

              {activeProp.type === 'STRING' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#9CA3AF] mb-1">Default Text</label>
                    <input
                      type="text"
                      value={String(activeProp.defaultValue)}
                      onChange={(e) => updateProp({ ...activeProp, defaultValue: e.target.value })}
                      className="w-full px-3 py-1.5 text-sm rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9CA3AF] mb-1">String Subtype</label>
                    <select
                      value={activeProp.subtype}
                      onChange={(e) => updateProp({ ...activeProp, subtype: e.target.value as PropSubtype })}
                      className="w-full px-3 py-1.5 text-sm font-mono rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
                    >
                      <option value="NONE">NONE (Plain text)</option>
                      <option value="FILE_PATH">FILE_PATH (File browser)</option>
                      <option value="DIR_PATH">DIR_PATH (Folder browser)</option>
                    </select>
                  </div>
                </div>
              )}

              {activeProp.type === 'COLOR' && (
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1.5">Default Linear RGB</label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={rgbTupleToHex(
                        Array.isArray(activeProp.defaultValue)
                          ? activeProp.defaultValue
                          : [0.91, 0.49, 0.05]
                      )}
                      onChange={(e) =>
                        updateProp({ ...activeProp, defaultValue: hexToRgbTuple(e.target.value) })
                      }
                      className="w-12 h-8 rounded bg-[#141517] border border-[#2D3036] cursor-pointer"
                    />
                    <span className="text-xs font-mono text-[#9CA3AF]">
                      (
                      {(Array.isArray(activeProp.defaultValue) ? activeProp.defaultValue : [0.9, 0.5, 0.1])
                        .map((n) => n.toFixed(2))
                        .join(', ')}
                      )
                    </span>
                  </div>
                </div>
              )}

              {activeProp.type === 'ENUM' && (
                <div className="space-y-2.5 pt-2 border-t border-[#2D3036]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#D1D5DB]">Enum Choices</span>
                    <button
                      type="button"
                      onClick={() => {
                        const items = [...(activeProp.enumItems ?? [])];
                        const n = items.length + 1;
                        items.push({
                          identifier: `OPT_${n}`,
                          name: `Option ${n}`,
                          description: '',
                        });
                        updateProp({ ...activeProp, enumItems: items });
                      }}
                      className="text-xs text-[#E87D0D] hover:underline cursor-pointer"
                    >
                      + Add Choice
                    </button>
                  </div>
                  {(activeProp.enumItems ?? []).map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        value={item.identifier}
                        onChange={(e) =>
                          updateEnumItem(idx, {
                            identifier: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '_'),
                          })
                        }
                        placeholder="KEY"
                        className="col-span-4 px-2 py-1 text-xs font-mono rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6]"
                      />
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => updateEnumItem(idx, { name: e.target.value })}
                        placeholder="Label"
                        className="col-span-7 px-2 py-1 text-xs rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = (activeProp.enumItems ?? []).filter((_, i) => i !== idx);
                          updateProp({ ...activeProp, enumItems: next });
                        }}
                        className="col-span-1 p-1 text-[#6B7280] hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

function rgbTupleToHex(rgb: [number, number, number]): string {
  const toHex = (c: number) =>
    Math.max(0, Math.min(255, Math.round(c * 255)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(rgb[0])}${toHex(rgb[1])}${toHex(rgb[2])}`;
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [Number(r.toFixed(3)), Number(g.toFixed(3)), Number(b.toFixed(3))];
}
