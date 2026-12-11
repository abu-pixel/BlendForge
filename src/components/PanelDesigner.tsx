import React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { BLENDER_ICONS } from '../data/presets';
import {
  AddonOperator,
  AddonPanel,
  AddonProperty,
  PanelItemKind,
  PanelLayoutItem,
} from '../types/addon';
import { derivePanelClassName } from '../utils/codeGenerator';

interface PanelDesignerProps {
  panel: AddonPanel;
  properties: AddonProperty[];
  operators: AddonOperator[];
  onChange: (panel: AddonPanel) => void;
}

export const PanelDesigner: React.FC<PanelDesignerProps> = ({
  panel,
  properties,
  operators,
  onChange,
}) => {
  const updateMeta = <K extends keyof AddonPanel>(key: K, val: AddonPanel[K]) => {
    const next = { ...panel, [key]: val };
    if (key === 'category' || key === 'label' || key === 'spaceType') {
      const cls = derivePanelClassName(next.category, next.label, next.spaceType);
      next.className = cls;
      next.idname = cls;
    }
    onChange(next);
  };

  const addItem = (kind: PanelItemKind) => {
    const id = `item_${Date.now()}_${panel.items.length}`;
    let item: PanelLayoutItem = { id, kind, groupedInBox: false };

    if (kind === 'PROP') {
      item = { ...item, refId: properties[0]?.id ?? '' };
    } else if (kind === 'OPERATOR') {
      item = { ...item, refId: operators[0]?.id ?? '', scaleY: 1.2 };
    } else if (kind === 'BOX_HEADER') {
      item = { ...item, text: 'Parameters', icon: 'SETTINGS' };
    } else if (kind === 'LABEL') {
      item = { ...item, text: 'Actions', icon: 'NONE' };
    }

    onChange({ ...panel, items: [...panel.items, item] });
  };

  const updateItem = (id: string, patch: Partial<PanelLayoutItem>) => {
    onChange({
      ...panel,
      items: panel.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    });
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= panel.items.length) return;
    const next = [...panel.items];
    const [removed] = next.splice(idx, 1);
    next.splice(target, 0, removed);
    onChange({ ...panel, items: next });
  };

  const removeItem = (id: string) => {
    onChange({ ...panel, items: panel.items.filter((it) => it.id !== id) });
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#2D3036]">
        <h1 className="text-xl font-semibold text-[#F3F4F6]">04. UI Panel Layout</h1>
        <p className="mt-1 text-sm text-[#9CA3AF]">
          Configure where your <span className="font-mono text-[#D1D5DB]">bpy.types.Panel</span> appears and compose its rows, boxes, and buttons.
        </p>
      </div>

      {/* Panel Target Settings */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4 rounded-lg border border-[#2D3036] bg-[#18191C]">
        <div>
          <label className="block text-xs text-[#9CA3AF] mb-1">Panel Header Label</label>
          <input
            type="text"
            value={panel.label}
            onChange={(e) => updateMeta('label', e.target.value)}
            className="w-full px-3 py-1.5 text-sm rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#9CA3AF] mb-1">N-Panel Tab (bl_category)</label>
          <input
            type="text"
            value={panel.category}
            onChange={(e) => updateMeta('category', e.target.value)}
            className="w-full px-3 py-1.5 text-sm rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#9CA3AF] mb-1">Space Type</label>
          <select
            value={panel.spaceType}
            onChange={(e) => updateMeta('spaceType', e.target.value as AddonPanel['spaceType'])}
            className="w-full px-3 py-1.5 text-sm font-mono rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
          >
            <option value="VIEW_3D">VIEW_3D (3D Viewport)</option>
            <option value="NODE_EDITOR">NODE_EDITOR (Shader / Geo)</option>
            <option value="IMAGE_EDITOR">IMAGE_EDITOR (UV / Image)</option>
            <option value="PROPERTIES">PROPERTIES</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-[#9CA3AF] mb-1">Region Type</label>
          <select
            value={panel.regionType}
            onChange={(e) => updateMeta('regionType', e.target.value as AddonPanel['regionType'])}
            className="w-full px-3 py-1.5 text-sm font-mono rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
          >
            <option value="UI">UI (N-Panel Sidebar)</option>
            <option value="TOOLS">TOOLS (Left Toolbar)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-[#9CA3AF] mb-1">Active Context Filter</label>
          <select
            value={panel.context}
            onChange={(e) => updateMeta('context', e.target.value as AddonPanel['context'])}
            className="w-full px-3 py-1.5 text-sm font-mono rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
          >
            <option value="objectmode">objectmode</option>
            <option value="mesh_edit">mesh_edit</option>
            <option value="all">All Modes</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-[#9CA3AF] mb-1">Class / bl_idname</label>
          <input
            type="text"
            value={panel.idname}
            onChange={(e) => onChange({ ...panel, idname: e.target.value, className: e.target.value })}
            className="w-full px-3 py-1.5 text-xs font-mono rounded bg-[#141517] border border-[#2D3036] text-[#D1D5DB] focus:outline-none focus:border-[#E87D0D]"
          />
        </div>
      </div>

      {/* Add Layout Element Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-semibold text-[#D1D5DB]">Panel Row Stack</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { kind: 'PROP', label: 'Property Field' },
              { kind: 'OPERATOR', label: 'Operator Button' },
              { kind: 'BOX_HEADER', label: 'Box Container' },
              { kind: 'LABEL', label: 'Text Label' },
              { kind: 'SEPARATOR', label: 'Separator' },
            ] as { kind: PanelItemKind; label: string }[]
          ).map((btn) => (
            <button
              key={btn.kind}
              type="button"
              onClick={() => addItem(btn.kind)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#2D3036] bg-[#18191C] text-[#D1D5DB] hover:border-[#E87D0D] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3 h-3 text-[#E87D0D]" />
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Layout Items List */}
      {panel.items.length === 0 ? (
        <div className="p-8 rounded-lg border border-dashed border-[#2D3036] bg-[#18191C] text-center">
          <p className="text-sm text-[#D1D5DB]">Panel layout is empty</p>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            Add Property fields and Operator buttons above to compose your Blender N-Panel.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {panel.items.map((item, idx) => (
            <div
              key={item.id}
              className={`p-3 rounded-lg border border-[#2D3036] bg-[#18191C] flex flex-wrap items-center gap-3 ${
                item.groupedInBox ? 'ml-5' : ''
              }`}
            >
              {/* Reorder Controls */}
              <div className="flex flex-col gap-0.5 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveItem(idx, -1)}
                  className="p-0.5 text-[#9CA3AF] hover:text-white disabled:opacity-25 cursor-pointer"
                  title="Move up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === panel.items.length - 1}
                  onClick={() => moveItem(idx, 1)}
                  className="p-0.5 text-[#9CA3AF] hover:text-white disabled:opacity-25 cursor-pointer"
                  title="Move down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Kind Label */}
              <span className="w-24 shrink-0 text-[11px] font-mono text-[#9CA3AF]">
                {item.kind}
              </span>

              {/* Kind-specific Controls */}
              <div className="flex-1 min-w-[200px] flex flex-wrap items-center gap-2.5">
                {item.kind === 'PROP' && (
                  <select
                    value={item.refId ?? ''}
                    onChange={(e) => updateItem(item.id, { refId: e.target.value })}
                    className="px-2.5 py-1.5 text-xs rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] min-w-[180px]"
                  >
                    {properties.length === 0 && <option value="">No properties available</option>}
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label} ({p.name})
                      </option>
                    ))}
                  </select>
                )}

                {item.kind === 'OPERATOR' && (
                  <>
                    <select
                      value={item.refId ?? ''}
                      onChange={(e) => updateItem(item.id, { refId: e.target.value })}
                      className="px-2.5 py-1.5 text-xs rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] min-w-[170px]"
                    >
                      {operators.length === 0 && <option value="">No operators available</option>}
                      {operators.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label} ({o.idname})
                        </option>
                      ))}
                    </select>
                    <label className="flex items-center gap-1.5 text-xs text-[#9CA3AF]">
                      <span>Height</span>
                      <input
                        type="number"
                        min={1}
                        max={2.5}
                        step={0.1}
                        value={item.scaleY ?? 1.0}
                        onChange={(e) =>
                          updateItem(item.id, { scaleY: parseFloat(e.target.value || '1') })
                        }
                        className="w-14 px-2 py-1 text-xs font-mono rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6]"
                      />
                    </label>
                    <label className="flex items-center gap-1.5 text-xs text-[#9CA3AF] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(item.alert)}
                        onChange={(e) => updateItem(item.id, { alert: e.target.checked })}
                        className="accent-[#E87D0D]"
                      />
                      <span>Alert tint</span>
                    </label>
                  </>
                )}

                {(item.kind === 'BOX_HEADER' || item.kind === 'LABEL') && (
                  <>
                    <input
                      type="text"
                      value={item.text ?? ''}
                      onChange={(e) => updateItem(item.id, { text: e.target.value })}
                      placeholder="Label text..."
                      className="px-2.5 py-1.5 text-xs rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] flex-1 min-w-[140px]"
                    />
                    <select
                      value={item.icon ?? 'NONE'}
                      onChange={(e) => updateItem(item.id, { icon: e.target.value })}
                      className="px-2 py-1.5 text-xs font-mono rounded bg-[#141517] border border-[#2D3036] text-[#D1D5DB]"
                    >
                      {BLENDER_ICONS.map((ic) => (
                        <option key={ic.value} value={ic.value}>
                          {ic.value}
                        </option>
                      ))}
                    </select>
                  </>
                )}

                {item.kind === 'SEPARATOR' && (
                  <span className="text-xs text-[#6B7280]">Vertical spacing divider</span>
                )}
              </div>

              {/* Box Indentation Toggle & Delete */}
              <div className="flex items-center gap-3 shrink-0">
                {item.kind !== 'BOX_HEADER' && (
                  <label className="flex items-center gap-1.5 text-xs text-[#9CA3AF] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(item.groupedInBox)}
                      onChange={(e) => updateItem(item.id, { groupedInBox: e.target.checked })}
                      className="accent-[#E87D0D]"
                    />
                    <span>Inside Box</span>
                  </label>
                )}
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="p-1.5 text-[#6B7280] hover:text-red-400 transition-colors cursor-pointer"
                  title="Remove row"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
