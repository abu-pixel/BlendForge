import React from 'react';
import { AlertTriangle, CheckCircle2, FileDown } from 'lucide-react';
import { BLENDER_CATEGORIES, BLENDER_MIN_VERSIONS, SPDX_LICENSES } from '../data/presets';
import { AddonMeta, PackageLayout, TargetFormat, ValidationIssue } from '../types/addon';
import { sanitizeIdentifier } from '../utils/codeGenerator';

interface MetadataEditorProps {
  meta: AddonMeta;
  onChange: (meta: AddonMeta) => void;
  issues: ValidationIssue[];
  onExportPy: () => void;
  onExportJson: () => void;
}

export const MetadataEditor: React.FC<MetadataEditorProps> = ({
  meta,
  onChange,
  issues,
  onExportPy,
  onExportJson,
}) => {
  const update = <K extends keyof AddonMeta>(key: K, value: AddonMeta[K]) => {
    onChange({ ...meta, [key]: value });
  };

  const handleNameChange = (name: string) => {
    const autoSlug = meta.slug === sanitizeIdentifier(meta.name, 'my_addon')
      ? sanitizeIdentifier(name, 'my_addon')
      : meta.slug;
    onChange({ ...meta, name, slug: autoSlug });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#2D3036]">
        <div>
          <h1 className="text-xl font-semibold text-[#F3F4F6]">01. Manifest & Identity</h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Configure package metadata for Blender 4.2+ Extensions or classic bl_info add-ons.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExportPy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#2D3036] bg-[#1E2024] text-[#F3F4F6] hover:border-[#4B5563] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            Download .py
          </button>
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#2D3036] bg-[#1E2024] text-[#D1D5DB] hover:border-[#4B5563] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Save Project JSON
          </button>
        </div>
      </div>

      {/* Target Architecture Selector */}
      <section className="space-y-3">
        <div className="text-xs font-semibold text-[#D1D5DB]">Target Format & Packaging</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(
            [
              {
                id: 'extension_42',
                title: 'Blender 4.2+ Extension',
                desc: 'Generates blender_manifest.toml + relative package modules for drag-and-drop install.',
              },
              {
                id: 'legacy_addon',
                title: 'Classic Add-on (3.6 – 4.1+)',
                desc: 'Uses standard bl_info dictionary compatible with all legacy Blender releases.',
              },
            ] as { id: TargetFormat; title: string; desc: string }[]
          ).map((fmt) => {
            const active = meta.targetFormat === fmt.id;
            return (
              <button
                key={fmt.id}
                type="button"
                onClick={() => update('targetFormat', fmt.id)}
                className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#E87D0D] bg-[#232529]'
                    : 'border-[#2D3036] bg-[#18191C] hover:border-[#3F444D]'
                }`}
              >
                <div className="text-sm font-semibold text-[#F3F4F6]">{fmt.title}</div>
                <p className="mt-1 text-xs text-[#9CA3AF] leading-relaxed">{fmt.desc}</p>
              </button>
            );
          })}
        </div>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <span className="text-xs text-[#9CA3AF]">File Structure:</span>
          <div className="inline-flex p-0.5 rounded-md bg-[#18191C] border border-[#2D3036]">
            {(
              [
                { id: 'modular_zip', label: 'Modular Package (Recommended)' },
                { id: 'single_file', label: 'Single File' },
              ] as { id: PackageLayout; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => update('packageLayout', opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  meta.packageLayout === opt.id
                    ? 'bg-[#2B2E34] text-[#F3F4F6]'
                    : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Form Fields */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-[#2D3036]">
        <div>
          <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">Add-on Name</label>
          <input
            type="text"
            value={meta.name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="HardSurface QuickKit"
            className="w-full px-3 py-2 text-sm rounded-md bg-[#18191C] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
            Module Slug <span className="text-[#6B7280] font-normal">(snake_case ID)</span>
          </label>
          <input
            type="text"
            value={meta.slug}
            onChange={(e) => update('slug', e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'))}
            placeholder="hardsurface_quickkit"
            className="w-full px-3 py-2 text-sm font-mono rounded-md bg-[#18191C] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">Tagline / Description</label>
          <input
            type="text"
            value={meta.tagline}
            onChange={(e) => update('tagline', e.target.value)}
            placeholder="Short summary shown in Blender Preferences"
            className="w-full px-3 py-2 text-sm rounded-md bg-[#18191C] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">Author / Maintainer</label>
          <input
            type="text"
            value={meta.author}
            onChange={(e) => update('author', e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#18191C] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">Version</label>
            <input
              type="text"
              value={meta.version}
              onChange={(e) => update('version', e.target.value)}
              placeholder="1.0.0"
              className="w-full px-3 py-2 text-sm font-mono rounded-md bg-[#18191C] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">Blender Min</label>
            <select
              value={meta.blenderMin}
              onChange={(e) => update('blenderMin', e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono rounded-md bg-[#18191C] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
            >
              {BLENDER_MIN_VERSIONS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">Blender Category</label>
          <select
            value={meta.category}
            onChange={(e) => update('category', e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#18191C] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
          >
            {BLENDER_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">SPDX License</label>
          <select
            value={meta.license}
            onChange={(e) => update('license', e.target.value)}
            className="w-full px-3 py-2 text-sm font-mono rounded-md bg-[#18191C] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
          >
            {SPDX_LICENSES.map((lic) => (
              <option key={lic} value={lic}>
                {lic}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">Documentation / Repository URL</label>
          <input
            type="url"
            value={meta.website}
            onChange={(e) => update('website', e.target.value)}
            placeholder="https://github.com/your-org/your-addon"
            className="w-full px-3 py-2 text-sm rounded-md bg-[#18191C] border border-[#2D3036] text-[#F3F4F6] focus:outline-none focus:border-[#E87D0D]"
          />
        </div>
      </section>

      {/* Diagnostics */}
      <section className="pt-4 border-t border-[#2D3036]">
        <div className="text-xs font-semibold text-[#D1D5DB] mb-3">Package Diagnostics</div>
        {issues.length === 0 ? (
          <div className="flex items-center gap-2.5 p-3.5 rounded-lg border border-[#2D3036] bg-[#18191C] text-xs text-[#D1D5DB]">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
            <span>Manifest, identifiers, and operator bindings pass Blender packaging checks.</span>
          </div>
        ) : (
          <div className="space-y-2">
            {issues.map((issue) => (
              <div
                key={issue.id}
                className="flex items-start gap-2.5 p-3 rounded-lg border border-[#2D3036] bg-[#18191C] text-xs"
              >
                <AlertTriangle
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    issue.severity === 'error' ? 'text-red-400' : 'text-amber-400'
                  }`}
                />
                <div>
                  <span className="font-semibold text-[#F3F4F6] uppercase text-[10px] mr-2">
                    {issue.severity}
                  </span>
                  <span className="text-[#D1D5DB]">{issue.message}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
