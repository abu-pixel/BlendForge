import React from 'react';
import { AddonProject } from '../types/addon';

interface InstallGuideViewProps {
  project: AddonProject;
  onExportZip: () => void;
  onExportPy: () => void;
}

export const InstallGuideView: React.FC<InstallGuideViewProps> = ({
  project,
  onExportZip,
  onExportPy,
}) => {
  const isExt = project.meta.targetFormat === 'extension_42';

  return (
    <div className="flex-1 overflow-y-auto bg-[#141517]">
      <div className="max-w-4xl mx-auto px-6 py-10 space-y-8">
        <div className="pb-6 border-b border-[#2D3036]">
          <h1 className="text-2xl font-semibold text-[#F3F4F6]">
            Installing "{project.meta.name}" in Blender
          </h1>
          <p className="mt-1.5 text-sm text-[#9CA3AF]">
            Step-by-step installation instructions matched to your current build target (
            {isExt ? 'Blender 4.2+ Extension' : 'Classic Add-on'}).
          </p>
        </div>

        <div className="space-y-6">
          <div className="p-6 rounded-lg border border-[#2D3036] bg-[#18191C] space-y-3">
            <h2 className="text-base font-semibold text-[#F3F4F6]">
              01. Export Your Add-on Package
            </h2>
            <p className="text-sm text-[#9CA3AF] leading-relaxed">
              {isExt
                ? 'Blender 4.2+ Extensions package your Python modules alongside blender_manifest.toml at the root of the .zip archive.'
                : 'Classic Blender add-ons use the bl_info dictionary inside a single .py file or a folder-wrapped .zip archive.'}
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onExportZip}
                className="px-4 py-2 text-xs font-semibold rounded-md bg-[#E87D0D] text-[#141517] hover:bg-[#F58E22] transition-colors cursor-pointer"
              >
                Download {project.meta.slug}-v{project.meta.version}.zip
              </button>
              <button
                type="button"
                onClick={onExportPy}
                className="px-4 py-2 text-xs font-medium rounded-md border border-[#2D3036] bg-[#141517] text-[#F3F4F6] hover:border-[#4B5563] transition-colors cursor-pointer"
              >
                Download Single {project.meta.slug}.py
              </button>
            </div>
          </div>

          <div className="p-6 rounded-lg border border-[#2D3036] bg-[#18191C] space-y-3">
            <h2 className="text-base font-semibold text-[#F3F4F6]">
              02. Install in Blender Preferences
            </h2>
            {isExt ? (
              <ol className="list-decimal list-inside space-y-2 text-sm text-[#D1D5DB]">
                <li>
                  Open Blender 4.2 or newer and go to{' '}
                  <span className="font-mono text-[#F3F4F6]">Edit &gt; Preferences &gt; Get Extensions</span>{' '}
                  (or drag-and-drop the <span className="font-mono text-[#F3F4F6]">.zip</span> directly onto the Blender window).
                </li>
                <li>
                  Click the top-right dropdown arrow and choose{' '}
                  <span className="font-mono text-[#F3F4F6]">Install from Disk...</span>.
                </li>
                <li>
                  Select <span className="font-mono text-[#F3F4F6]">{project.meta.slug}-v{project.meta.version}.zip</span> and confirm installation.
                </li>
              </ol>
            ) : (
              <ol className="list-decimal list-inside space-y-2 text-sm text-[#D1D5DB]">
                <li>
                  Open Blender and go to{' '}
                  <span className="font-mono text-[#F3F4F6]">Edit &gt; Preferences &gt; Add-ons</span>.
                </li>
                <li>
                  Click <span className="font-mono text-[#F3F4F6]">Install...</span> in the top-right bar.
                </li>
                <li>
                  Select your exported <span className="font-mono text-[#F3F4F6]">.zip</span> or{' '}
                  <span className="font-mono text-[#F3F4F6]">.py</span> file, then check the box next to{' '}
                  <span className="font-semibold text-[#F3F4F6]">{project.meta.name}</span> to enable it.
                </li>
              </ol>
            )}
          </div>

          <div className="p-6 rounded-lg border border-[#2D3036] bg-[#18191C] space-y-3">
            <h2 className="text-base font-semibold text-[#F3F4F6]">
              03. Locate Your Panel in the Viewport
            </h2>
            <p className="text-sm text-[#9CA3AF] leading-relaxed">
              Press <span className="font-mono text-[#F3F4F6]">N</span> inside the{' '}
              <span className="font-mono text-[#F3F4F6]">{project.panel.spaceType}</span> area to toggle the right-hand sidebar, then select the{' '}
              <span className="font-semibold text-[#F3F4F6]">{project.panel.category}</span> tab to access{' '}
              <span className="font-semibold text-[#F3F4F6]">{project.panel.label}</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
