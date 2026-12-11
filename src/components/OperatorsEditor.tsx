import React, { useState } from 'react';
import { Plus, Sparkles, Trash2 } from 'lucide-react';
import { BLENDER_ICONS, OPERATOR_SNIPPETS } from '../data/presets';
import { AddonOperator, OperatorPoll, OperatorSimAction } from '../types/addon';
import { deriveOperatorClassName } from '../utils/codeGenerator';

interface OperatorsEditorProps {
  operators: AddonOperator[];
  onChange: (ops: AddonOperator[]) => void;
}

const POLL_OPTIONS: { value: OperatorPoll; label: string }[] = [
  { value: 'ALWAYS', label: 'Always Enabled' },
  { value: 'ACTIVE_OBJECT', label: 'Require Active Object' },
  { value: 'ACTIVE_MESH', label: 'Require Active Mesh' },
  { value: 'SELECTED_OBJECTS', label: 'Require Selected Objects' },
  { value: 'OBJECT_MODE', label: 'Require Object Mode' },
  { value: 'EDIT_MESH', label: 'Require Mesh Edit Mode' },
];

const SIM_ACTIONS: { value: OperatorSimAction; label: string }[] = [
  { value: 'NONE', label: 'Log Execution Only' },
  { value: 'BEVEL_SMOOTH', label: 'Preview Bevel & Smooth' },
  { value: 'SUBDIVIDE', label: 'Preview Subdivision' },
  { value: 'ASSIGN_MATERIAL', label: 'Preview Material Color' },
  { value: 'ALIGN_ORIGIN', label: 'Preview Origin Snap' },
  { value: 'BATCH_RENAME', label: 'Preview Mesh Cleanup' },
  { value: 'EXPORT_SCENE', label: 'Preview GLB Export' },
];

export const OperatorsEditor: React.FC<OperatorsEditorProps> = ({ operators, onChange }) => {
  const [selectedId, setSelectedId] = useState<string>(operators[0]?.id ?? '');
  const activeOp = operators.find((o) => o.id === selectedId) ?? operators[0];

  const handleAdd = () => {
    const idx = operators.length + 1;
    const idname = `object.custom_action_${idx}`;
    const newOp: AddonOperator = {
      id: `op_${Date.now()}_${idx}`,
      idname,
      className: deriveOperatorClassName(idname),
      label: `Custom Action ${idx}`,
      description: 'Execute custom Blender operation on active scene',
      icon: 'PLAY',
      poll: 'SELECTED_OBJECTS',
      register: true,
      undo: true,
      simAction: 'NONE',
      codeBody: `count = len(context.selected_objects)\nself.report({'INFO'}, f"Processed {count} selected object(s)")\nreturn {'FINISHED'}`,
    };
    onChange([...operators, newOp]);
    setSelectedId(newOp.id);
  };

  const updateOp = (updated: AddonOperator) => {
    onChange(operators.map((o) => (o.id === updated.id ? updated : o)));
  };

  const deleteOp = (id: string) => {
    const remaining = operators.filter((o) => o.id !== id);
    onChange(remaining);
    if (selectedId === id) {
      setSelectedId(remaining[0]?.id ?? '');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#2D3036]">
        <div>
          <h1 className="text-xl font-semibold text-[#F3F4F6]">03. Operators</h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Author <span className="font-mono text-[#D1D5DB]">bpy.types.Operator</span> classes with poll guards and Python <span className="font-mono text-[#D1D5DB]">execute()</span> logic.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#2D3036] bg-[#18191C] text-[#F3F4F6] hover:border-[#E87D0D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 text-[#E87D0D]" />
          New Operator
        </button>
      </div>

      {operators.length === 0 ? (
        <div className="p-8 rounded-lg border border-dashed border-[#2D3036] bg-[#18191C] text-center">
          <p className="text-sm text-[#D1D5DB] font-medium">No operators created yet</p>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            Create an operator to wire buttons in your UI Panel and keyboard shortcuts.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Operator List */}
          <div className="lg:col-span-4 space-y-1.5">
            {operators.map((op) => {
              const isSelected = activeOp?.id === op.id;
              return (
                <div
                  key={op.id}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-md border transition-colors ${
                    isSelected
                      ? 'border-[#E87D0D] bg-[#232529]'
                      : 'border-[#2D3036] bg-[#18191C] hover:border-[#3F444D]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(op.id)}
                    className="flex-1 text-left min-w-0 cursor-pointer"
                  >
                    <div className="text-sm font-medium text-[#F3F4F6] truncate">{op.label}</div>
                    <div className="mt-0.5 text-xs text-[#9CA3AF] font-mono truncate">{op.idname}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteOp(op.id)}
                    title="Delete operator"
                    className="p-1.5 text-[#6B7280] hover:text-red-400 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Active Operator Inspector */}
          {activeOp && (
            <div className="lg:col-span-8 p-5 rounded-lg border border-[#2D3036] bg-[#18191C] space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1">Button Label</label>
                  <input
                    type="text"
                    value={activeOp.label}
                    onChange={(e) => updateOp({ ...activeOp, label: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1">bl_idname (category.name)</label>
                  <input
                    type="text"
                    value={activeOp.idname}
                    onChange={(e) => {
                      const idname = e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, '_');
                      updateOp({
                        ...activeOp,
                        idname,
                        className: deriveOperatorClassName(idname),
                      });
                    }}
                    className="w-full px-3 py-1.5 text-sm font-mono rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1">Class Name</label>
                  <input
                    type="text"
                    value={activeOp.className}
                    onChange={(e) => updateOp({ ...activeOp, className: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded bg-[#141517] border border-[#2D3036] text-[#D1D5DB] focus:outline-none focus:border-[#E87D0D]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1">Poll Guard</label>
                  <select
                    value={activeOp.poll}
                    onChange={(e) => updateOp({ ...activeOp, poll: e.target.value as OperatorPoll })}
                    className="w-full px-2.5 py-1.5 text-xs rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
                  >
                    {POLL_OPTIONS.map((po) => (
                      <option key={po.value} value={po.value}>
                        {po.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1">Blender Icon</label>
                  <select
                    value={activeOp.icon}
                    onChange={(e) => updateOp({ ...activeOp, icon: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
                  >
                    {BLENDER_ICONS.map((ic) => (
                      <option key={ic.value} value={ic.value}>
                        {ic.value}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1">Tooltip Description</label>
                  <input
                    type="text"
                    value={activeOp.description}
                    onChange={(e) => updateOp({ ...activeOp, description: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1">Live Viewport Preview Behavior</label>
                  <select
                    value={activeOp.simAction}
                    onChange={(e) =>
                      updateOp({ ...activeOp, simAction: e.target.value as OperatorSimAction })
                    }
                    className="w-full px-2.5 py-1.5 text-xs rounded bg-[#141517] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
                  >
                    {SIM_ACTIONS.map((sa) => (
                      <option key={sa.value} value={sa.value}>
                        {sa.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-5 pt-1 text-xs text-[#D1D5DB]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeOp.register}
                    onChange={(e) => updateOp({ ...activeOp, register: e.target.checked })}
                    className="accent-[#E87D0D]"
                  />
                  <span>REGISTER (Redo panel)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeOp.undo}
                    onChange={(e) => updateOp({ ...activeOp, undo: e.target.checked })}
                    className="accent-[#E87D0D]"
                  />
                  <span>UNDO</span>
                </label>
              </div>

              {/* Python execute() Body & Snippet Presets */}
              <div className="pt-3 border-t border-[#2D3036] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-mono text-[#D1D5DB]">def execute(self, context):</span>
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#E87D0D]" />
                    <select
                      value=""
                      onChange={(e) => {
                        const snip = OPERATOR_SNIPPETS.find((s) => s.id === e.target.value);
                        if (snip) {
                          updateOp({ ...activeOp, codeBody: snip.code });
                        }
                      }}
                      className="px-2 py-1 text-xs rounded bg-[#141517] border border-[#2D3036] text-[#D1D5DB] focus:outline-none focus:border-[#E87D0D]"
                    >
                      <option value="" disabled>
                        Insert bpy snippet...
                      </option>
                      {OPERATOR_SNIPPETS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <textarea
                  value={activeOp.codeBody}
                  onChange={(e) => updateOp({ ...activeOp, codeBody: e.target.value })}
                  rows={10}
                  spellCheck={false}
                  className="w-full p-3 text-xs leading-relaxed font-mono rounded-md bg-[#111214] border border-[#2D3036] text-[#E5E7EB] focus:outline-none focus:border-[#E87D0D] resize-y"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
