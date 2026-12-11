import React from 'react';
import {
  Box,
  FileCode2,
  FolderPlus,
  Keyboard,
  LayoutPanelLeft,
  SlidersHorizontal,
  Trash2,
  Wrench,
} from 'lucide-react';
import { AddonProject, ValidationIssue } from '../types/addon';

export type BuilderSection = 'meta' | 'properties' | 'operators' | 'panel' | 'keymaps';

interface ProjectSidebarProps {
  project: AddonProject;
  savedProjects: AddonProject[];
  activeSection: BuilderSection;
  onSelectSection: (section: BuilderSection) => void;
  onLoadProject: (id: string) => void;
  onNewProject: () => void;
  onDeleteProject: (id: string) => void;
  issues: ValidationIssue[];
}

export const ProjectSidebar: React.FC<ProjectSidebarProps> = ({
  project,
  savedProjects,
  activeSection,
  onSelectSection,
  onLoadProject,
  onNewProject,
  onDeleteProject,
  issues,
}) => {
  const sections: {
    id: BuilderSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    { id: 'meta', label: 'Manifest & Identity', icon: FileCode2 },
    { id: 'properties', label: 'Properties', icon: SlidersHorizontal, count: project.properties.length },
    { id: 'operators', label: 'Operators', icon: Wrench, count: project.operators.length },
    { id: 'panel', label: 'UI Panel Layout', icon: LayoutPanelLeft, count: project.panel.items.length },
    { id: 'keymaps', label: 'Keymaps & Prefs', icon: Keyboard, count: project.keymaps.length },
  ];

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;

  return (
    <aside className="w-[248px] shrink-0 border-r border-[#2D3036] bg-[#18191C] flex flex-col justify-between overflow-y-auto">
      <div>
        {/* Active Add-on Summary */}
        <div className="p-4 border-b border-[#2D3036]">
          <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
            <Box className="w-3.5 h-3.5 text-[#E87D0D]" />
            <span className="truncate font-mono">{project.meta.slug}</span>
          </div>
          <h2 className="mt-1.5 text-sm font-semibold text-[#F3F4F6] truncate">
            {project.meta.name || 'Untitled Add-on'}
          </h2>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-[#9CA3AF] font-mono">
            <span>v{project.meta.version}</span>
            <span aria-hidden="true">·</span>
            <span>Blender {project.meta.blenderMin}+</span>
          </div>
        </div>

        {/* Builder Modules Navigation */}
        <div className="p-3">
          <div className="px-2.5 pb-2 text-[11px] font-semibold tracking-wide text-[#9CA3AF]">
            Workbench Modules
          </div>
          <div className="space-y-0.5">
            {sections.map((sec) => {
              const Icon = sec.icon;
              const isActive = activeSection === sec.id;
              const secIssues = issues.filter((i) => i.section === sec.id);
              const hasErr = secIssues.some((i) => i.severity === 'error');
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => onSelectSection(sec.id)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#232529] text-[#F3F4F6]'
                      : 'text-[#9CA3AF] hover:bg-[#1E2024] hover:text-[#F3F4F6]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#E87D0D]' : 'text-[#6B7280]'}`} />
                    <span className="truncate">{sec.label}</span>
                  </span>
                  <span className="flex items-center gap-1.5 font-mono text-[11px] shrink-0">
                    {hasErr && <span className="text-red-400">!</span>}
                    {sec.count !== undefined && (
                      <span className={isActive ? 'text-[#F3F4F6]' : 'text-[#6B7280]'}>{sec.count}</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Saved Drafts */}
        <div className="p-3 border-t border-[#2D3036]">
          <div className="px-2.5 pb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wide text-[#9CA3AF]">
              Saved Add-ons
            </span>
            <button
              type="button"
              onClick={onNewProject}
              title="Create blank add-on project"
              className="p-1 text-[#9CA3AF] hover:text-[#F3F4F6] rounded transition-colors cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-0.5 max-h-56 overflow-y-auto">
            {savedProjects.map((item) => {
              const isCurrent = item.id === project.id;
              return (
                <div
                  key={item.id}
                  className={`group flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition-colors ${
                    isCurrent ? 'bg-[#232529] text-[#F3F4F6]' : 'text-[#9CA3AF] hover:bg-[#1E2024]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onLoadProject(item.id)}
                    className="flex-1 text-left truncate cursor-pointer pr-2"
                  >
                    <div className="truncate font-medium">{item.meta.name}</div>
                    <div className="text-[11px] text-[#6B7280] font-mono truncate">
                      {item.meta.targetFormat === 'extension_42' ? '4.2+ Ext' : 'Classic'} · v{item.meta.version}
                    </div>
                  </button>
                  {savedProjects.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteProject(item.id)}
                      title="Delete saved add-on"
                      className="opacity-0 group-hover:opacity-100 p-1 text-[#6B7280] hover:text-red-400 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Validation summary footer */}
      <div className="p-4 border-t border-[#2D3036] text-xs">
        <div className="font-medium text-[#D1D5DB]">Validation Check</div>
        {errorCount === 0 && warningCount === 0 ? (
          <p className="mt-1 text-[#16A34A]">All Blender checks passed</p>
        ) : (
          <p className="mt-1 text-[#9CA3AF] font-mono">
            {errorCount > 0 && <span className="text-red-400">{errorCount} error(s)</span>}
            {errorCount > 0 && warningCount > 0 && ' · '}
            {warningCount > 0 && <span className="text-amber-400">{warningCount} warning(s)</span>}
          </p>
        )}
      </div>
    </aside>
  );
};
