import React from 'react';
import { Download } from 'lucide-react';

export type WorkspaceTab = 'builder' | 'code' | 'templates' | 'install';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onExportZip: () => void;
  hasErrors: boolean;
}

const NAV_ITEMS: { id: WorkspaceTab; label: string }[] = [
  { id: 'builder', label: 'Builder' },
  { id: 'code', label: 'Code Explorer' },
  { id: 'templates', label: 'Templates' },
  { id: 'install', label: 'Install Guide' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onExportZip,
  hasErrors,
}) => {
  return (
    <header className="h-14 border-b border-[#2D3036] bg-[#141517] px-6 flex items-center justify-between gap-8 shrink-0">
      {/* Zone 1: Single-element brand wordmark */}
      <button
        type="button"
        onClick={() => onSelectTab('builder')}
        className="text-[17px] font-bold tracking-tight text-[#F3F4F6] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        BlendForge
      </button>

      {/* Zone 2: Clean single-line text navigation */}
      <nav aria-label="Primary" className="flex items-center gap-7 overflow-x-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive ? 'text-[#F3F4F6]' : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-[#E87D0D]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Primary CTA */}
      <div className="shrink-0">
        <button
          type="button"
          onClick={onExportZip}
          title={hasErrors ? 'Resolve validation errors before exporting' : 'Package and download Blender add-on .zip'}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-[#E87D0D] text-[#141517] hover:bg-[#F58E22] active:translate-y-px transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" strokeWidth={2.2} />
          Export Add-on
        </button>
      </div>
    </header>
  );
};
