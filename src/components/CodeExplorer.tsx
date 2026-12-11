import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FileText } from 'lucide-react';
import { AddonProject } from '../types/addon';
import { generateAddonFiles } from '../utils/codeGenerator';

interface CodeExplorerProps {
  project: AddonProject;
  onExportZip: () => void;
}

export const CodeExplorer: React.FC<CodeExplorerProps> = ({ project, onExportZip }) => {
  const files = useMemo(() => generateAddonFiles(project), [project]);
  const [activePath, setActivePath] = useState<string>(files[0]?.path ?? '');
  const [copied, setCopied] = useState(false);

  const activeFile = files.find((f) => f.path === activePath) ?? files[0];

  const handleCopy = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadSingle = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.path.split('/').pop() || 'addon.py';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="flex-1 flex min-h-0 bg-[#141517]">
      {/* File Tree Sidebar */}
      <aside className="w-64 shrink-0 border-r border-[#2D3036] bg-[#18191C] p-4 flex flex-col justify-between">
        <div>
          <div className="text-[11px] font-semibold text-[#9CA3AF] pb-2.5">
            Generated Package Files ({files.length})
          </div>
          <div className="space-y-1">
            {files.map((file) => {
              const isSelected = activeFile?.path === file.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setActivePath(file.path)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-mono rounded-md transition-colors text-left cursor-pointer ${
                    isSelected
                      ? 'bg-[#232529] text-[#F3F4F6]'
                      : 'text-[#9CA3AF] hover:bg-[#1E2024] hover:text-[#F3F4F6]'
                  }`}
                >
                  {file.language === 'toml' ? (
                    <FileText className="w-3.5 h-3.5 text-[#E87D0D] shrink-0" />
                  ) : (
                    <FileCode2 className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                  )}
                  <span className="truncate">{file.path}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-[#2D3036] text-xs text-[#9CA3AF] space-y-2">
          <div>
            Format:{' '}
            <span className="text-[#F3F4F6]">
              {project.meta.targetFormat === 'extension_42' ? 'Blender 4.2+ Extension' : 'Classic bl_info'}
            </span>
          </div>
          <button
            type="button"
            onClick={onExportZip}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-md bg-[#E87D0D] text-[#141517] hover:bg-[#F58E22] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download Full .zip
          </button>
        </div>
      </aside>

      {/* Code Viewer Pane */}
      <div className="flex-1 flex flex-col min-w-0">
        {activeFile && (
          <>
            <div className="px-6 py-3 border-b border-[#2D3036] bg-[#18191C] flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-sm font-mono font-medium text-[#F3F4F6] truncate">
                  {activeFile.path}
                </div>
                <div className="text-xs text-[#9CA3AF] truncate">{activeFile.summary}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#2D3036] bg-[#141517] text-[#D1D5DB] hover:border-[#4B5563] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSingle}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#2D3036] bg-[#141517] text-[#D1D5DB] hover:border-[#4B5563] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Save File
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-5 bg-[#111214]">
              <table className="w-full border-collapse font-mono text-xs leading-6">
                <tbody>
                  {activeFile.content.split('\n').map((line, i) => (
                    <tr key={i} className="hover:bg-[#1B1D20]">
                      <td className="w-12 pr-4 text-right text-[#4B5563] select-none align-top">
                        {i + 1}
                      </td>
                      <td className="whitespace-pre text-[#E5E7EB]">{highlightLine(line)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

function highlightLine(line: string): React.ReactNode {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('#')) {
    return <span className="text-[#6B7280]">{line}</span>;
  }
  if (trimmed.startsWith('class ') || trimmed.startsWith('def ') || trimmed.startsWith('from ') || trimmed.startsWith('import ')) {
    const parts = line.split(/^(\s*)(class|def|from|import)\b/);
    if (parts.length >= 4) {
      return (
        <>
          <span>{parts[1]}</span>
          <span className="text-[#E87D0D] font-medium">{parts[2]}</span>
          <span className="text-[#E5E7EB]">{parts.slice(3).join('')}</span>
        </>
      );
    }
  }
  if (trimmed.startsWith('return ') || trimmed.startsWith('@classmethod')) {
    return <span className="text-[#93C5FD]">{line}</span>;
  }
  return line;
}
