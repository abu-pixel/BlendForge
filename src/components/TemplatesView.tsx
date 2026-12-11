import React from 'react';
import { ArrowRight, Upload } from 'lucide-react';
import { STARTER_TEMPLATES } from '../data/presets';
import { AddonProject } from '../types/addon';

interface TemplatesViewProps {
  onUseTemplate: (tpl: AddonProject) => void;
  onImportJson: (project: AddonProject) => void;
}

export const TemplatesView: React.FC<TemplatesViewProps> = ({
  onUseTemplate,
  onImportJson,
}) => {
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AddonProject;
        if (parsed && parsed.meta && parsed.panel) {
          onImportJson({ ...parsed, id: `proj_${Date.now()}` });
        }
      } catch {
        // Ignore invalid JSON files cleanly
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#141517]">
      <div className="max-w-5xl mx-auto px-6 py-10 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#2D3036]">
          <div>
            <h1 className="text-2xl font-semibold text-[#F3F4F6] text-balance">
              Blender Add-on Starter Blueprints
            </h1>
            <p className="mt-1.5 text-sm text-[#9CA3AF]">
              Load a complete, production-ready add-on scaffold with pre-wired properties, operators, and N-panel layouts.
            </p>
          </div>

          <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border border-[#2D3036] bg-[#18191C] text-[#F3F4F6] hover:border-[#E87D0D] transition-colors cursor-pointer whitespace-nowrap shrink-0">
            <Upload className="w-3.5 h-3.5 text-[#E87D0D]" />
            Import .blendforge.json
            <input
              type="file"
              accept=".json"
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {STARTER_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              className="p-6 rounded-lg border border-[#2D3036] bg-[#18191C] flex flex-col justify-between gap-5"
            >
              <div>
                <div className="text-xs text-[#9CA3AF] font-mono">
                  {tpl.meta.category} · {tpl.meta.targetFormat === 'extension_42' ? 'Blender 4.2+ Extension' : 'Classic bl_info'}
                </div>
                <h2 className="mt-2 text-lg font-semibold text-[#F3F4F6]">{tpl.meta.name}</h2>
                <p className="mt-1.5 text-sm text-[#9CA3AF] leading-relaxed">{tpl.meta.tagline}</p>

                <div className="mt-4 pt-4 border-t border-[#2D3036] flex flex-wrap gap-4 text-xs text-[#D1D5DB] font-mono">
                  <span>{tpl.properties.length} Properties</span>
                  <span aria-hidden="true">·</span>
                  <span>{tpl.operators.length} Operators</span>
                  <span aria-hidden="true">·</span>
                  <span>{tpl.keymaps.length} Keymaps</span>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => onUseTemplate(tpl)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-[#232529] border border-[#3F444D] text-[#F3F4F6] hover:border-[#E87D0D] hover:bg-[#2B2E34] transition-colors cursor-pointer"
                >
                  Open in Builder
                  <ArrowRight className="w-3.5 h-3.5 text-[#E87D0D]" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
