import JSZip from 'jszip';
import { AddonProject } from '../types/addon';
import { generateAddonFiles } from './codeGenerator';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportAddonZip(project: AddonProject): Promise<string> {
  const zip = new JSZip();
  const files = generateAddonFiles(project);

  for (const file of files) {
    // If single_file legacy addon is exported as zip, wrap inside slug folder so Blender's Install from Disk recognizes it cleanly
    if (project.meta.targetFormat === 'legacy_addon' && project.meta.packageLayout === 'single_file') {
      zip.file(`${project.meta.slug}/__init__.py`, file.content);
    } else {
      zip.file(file.path, file.content);
    }
  }

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const filename = `${project.meta.slug}-v${project.meta.version}.zip`;
  triggerDownload(blob, filename);
  return filename;
}

export function exportSinglePythonFile(project: AddonProject): string {
  const singleProject: AddonProject = {
    ...project,
    meta: {
      ...project.meta,
      targetFormat: 'legacy_addon',
      packageLayout: 'single_file',
    },
  };
  const files = generateAddonFiles(singleProject);
  const pyFile = files[0];
  const filename = `${project.meta.slug}.py`;
  const blob = new Blob([pyFile.content], { type: 'text/x-python;charset=utf-8' });
  triggerDownload(blob, filename);
  return filename;
}

export function exportProjectJson(project: AddonProject): string {
  const filename = `${project.meta.slug}.blendforge.json`;
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json;charset=utf-8' });
  triggerDownload(blob, filename);
  return filename;
}
