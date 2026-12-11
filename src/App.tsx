import React, { useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { CodeExplorer } from './components/CodeExplorer';
import { InstallGuideView } from './components/InstallGuideView';
import { KeymapsPrefsEditor } from './components/KeymapsPrefsEditor';
import { MetadataEditor } from './components/MetadataEditor';
import { OperatorsEditor } from './components/OperatorsEditor';
import { PanelDesigner } from './components/PanelDesigner';
import { BuilderSection, ProjectSidebar } from './components/ProjectSidebar';
import { PropertiesEditor } from './components/PropertiesEditor';
import { TemplatesView } from './components/TemplatesView';
import { TopBar, WorkspaceTab } from './components/TopBar';
import { ViewportPreview } from './components/ViewportPreview';
import { STARTER_TEMPLATES } from './data/presets';
import { AddonProject } from './types/addon';
import { validateProject } from './utils/codeGenerator';
import {
  exportAddonZip,
  exportProjectJson,
  exportSinglePythonFile,
} from './utils/exporter';

const STORAGE_KEY = 'blendforge_projects_v1';

function loadInitialProjects(): AddonProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AddonProject[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fall back to starter templates
  }
  return [
    structuredClone(STARTER_TEMPLATES[0]),
    structuredClone(STARTER_TEMPLATES[1]),
  ];
}

export default function App() {
  const [projects, setProjects] = useState<AddonProject[]>(loadInitialProjects);
  const [activeProjectId, setActiveProjectId] = useState<string>(() => projects[0].id);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('builder');
  const [activeSection, setActiveSection] = useState<BuilderSection>('meta');
  const [showPreview, setShowPreview] = useState<boolean>(true);
  const [toast, setToast] = useState<string | null>(null);

  const activeProject =
    projects.find((p) => p.id === activeProjectId) ?? projects[0];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // Ignore storage quota errors
    }
  }, [projects]);

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const updateActiveProject = (updater: (prev: AddonProject) => AddonProject) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === activeProject.id
          ? { ...updater(p), updatedAt: new Date().toISOString() }
          : p
      )
    );
  };

  const issues = useMemo(() => validateProject(activeProject), [activeProject]);
  const hasErrors = issues.some((i) => i.severity === 'error');

  const handleExportZip = async () => {
    const filename = await exportAddonZip(activeProject);
    showNotice(`Exported ${filename}`);
  };

  const handleExportPy = () => {
    const filename = exportSinglePythonFile(activeProject);
    showNotice(`Downloaded ${filename}`);
  };

  const handleExportJson = () => {
    const filename = exportProjectJson(activeProject);
    showNotice(`Saved ${filename}`);
  };

  const handleUseTemplate = (tpl: AddonProject) => {
    const clone: AddonProject = {
      ...structuredClone(tpl),
      id: `proj_${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    setProjects((prev) => [clone, ...prev]);
    setActiveProjectId(clone.id);
    setActiveTab('builder');
    setActiveSection('meta');
    showNotice(`Loaded template "${tpl.meta.name}"`);
  };

  const handleNewBlank = () => {
    const blank = STARTER_TEMPLATES[3];
    const clone: AddonProject = {
      ...structuredClone(blank),
      id: `proj_${Date.now()}`,
      meta: {
        ...blank.meta,
        name: `Custom Add-on ${projects.length + 1}`,
        slug: `custom_addon_${projects.length + 1}`,
      },
      updatedAt: new Date().toISOString(),
    };
    setProjects((prev) => [clone, ...prev]);
    setActiveProjectId(clone.id);
    setActiveSection('meta');
    showNotice('Created new add-on project');
  };

  const handleDeleteProject = (id: string) => {
    const next = projects.filter((p) => p.id !== id);
    if (next.length === 0) return;
    setProjects(next);
    if (activeProjectId === id) {
      setActiveProjectId(next[0].id);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-[#141517] text-[#F3F4F6] overflow-hidden">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onExportZip={handleExportZip}
        hasErrors={hasErrors}
      />

      {activeTab === 'builder' && (
        <div className="flex-1 flex min-h-0">
          <ProjectSidebar
            project={activeProject}
            savedProjects={projects}
            activeSection={activeSection}
            onSelectSection={setActiveSection}
            onLoadProject={(id) => setActiveProjectId(id)}
            onNewProject={handleNewBlank}
            onDeleteProject={handleDeleteProject}
            issues={issues}
          />

          {/* Main Editor Canvas */}
          <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
            {/* Compact Toolbar inside Builder Workspace */}
            <div className="px-6 py-2.5 border-b border-[#2D3036] bg-[#18191C] flex items-center justify-between gap-4 shrink-0">
              <div className="text-xs text-[#9CA3AF] truncate">
                <span className="text-[#D1D5DB] font-medium">{activeProject.meta.name}</span>
                <span className="mx-2" aria-hidden="true">/</span>
                <span className="font-mono">{activeProject.meta.targetFormat === 'extension_42' ? 'blender_manifest.toml' : 'bl_info'}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowPreview((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border border-[#2D3036] bg-[#141517] text-[#D1D5DB] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {showPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {showPreview ? 'Hide Viewport Preview' : 'Show Viewport Preview'}
              </button>
            </div>

            <div className="flex-1 flex min-h-0">
              {/* Active Configuration Section */}
              <div className="flex-1 overflow-y-auto p-6 lg:p-8 min-w-0">
                <div className="max-w-3xl">
                  {activeSection === 'meta' && (
                    <MetadataEditor
                      meta={activeProject.meta}
                      onChange={(meta) => updateActiveProject((p) => ({ ...p, meta }))}
                      issues={issues}
                      onExportPy={handleExportPy}
                      onExportJson={handleExportJson}
                    />
                  )}
                  {activeSection === 'properties' && (
                    <PropertiesEditor
                      properties={activeProject.properties}
                      onChange={(properties) => updateActiveProject((p) => ({ ...p, properties }))}
                    />
                  )}
                  {activeSection === 'operators' && (
                    <OperatorsEditor
                      operators={activeProject.operators}
                      onChange={(operators) => updateActiveProject((p) => ({ ...p, operators }))}
                    />
                  )}
                  {activeSection === 'panel' && (
                    <PanelDesigner
                      panel={activeProject.panel}
                      properties={activeProject.properties}
                      operators={activeProject.operators}
                      onChange={(panel) => updateActiveProject((p) => ({ ...p, panel }))}
                    />
                  )}
                  {activeSection === 'keymaps' && (
                    <KeymapsPrefsEditor
                      keymaps={activeProject.keymaps}
                      operators={activeProject.operators}
                      preferences={activeProject.preferences}
                      onChangeKeymaps={(keymaps) => updateActiveProject((p) => ({ ...p, keymaps }))}
                      onChangePreferences={(preferences) =>
                        updateActiveProject((p) => ({ ...p, preferences }))
                      }
                    />
                  )}
                </div>
              </div>

              {/* Right Interactive Blender Viewport & N-Panel Simulator */}
              {showPreview && (
                <div className="hidden lg:flex w-[410px] xl:w-[490px] 2xl:w-[540px] shrink-0 flex-col">
                  <ViewportPreview project={activeProject} />
                </div>
              )}
            </div>
          </main>
        </div>
      )}

      {activeTab === 'code' && (
        <CodeExplorer project={activeProject} onExportZip={handleExportZip} />
      )}

      {activeTab === 'templates' && (
        <TemplatesView
          onUseTemplate={handleUseTemplate}
          onImportJson={handleUseTemplate}
        />
      )}

      {activeTab === 'install' && (
        <InstallGuideView
          project={activeProject}
          onExportZip={handleExportZip}
          onExportPy={handleExportPy}
        />
      )}

      {/* Subtle Export Confirmation Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-md border border-[#3F444D] bg-[#232529] text-xs font-medium text-[#F3F4F6] shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
