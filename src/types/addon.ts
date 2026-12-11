export type TargetFormat = 'extension_42' | 'legacy_addon';
export type PackageLayout = 'modular_zip' | 'single_file';

export type PropType = 'FLOAT' | 'INT' | 'BOOL' | 'STRING' | 'ENUM' | 'COLOR';

export type PropSubtype =
  | 'NONE'
  | 'FACTOR'
  | 'PERCENTAGE'
  | 'DISTANCE'
  | 'ANGLE'
  | 'FILE_PATH'
  | 'DIR_PATH'
  | 'COLOR';

export interface EnumItem {
  identifier: string;
  name: string;
  description: string;
}

export interface AddonProperty {
  id: string;
  name: string; // valid python identifier
  label: string;
  description: string;
  type: PropType;
  subtype: PropSubtype;
  defaultValue: string | number | boolean | [number, number, number];
  min?: number;
  max?: number;
  step?: number;
  enumItems?: EnumItem[];
}

export type OperatorPoll =
  | 'ALWAYS'
  | 'ACTIVE_OBJECT'
  | 'ACTIVE_MESH'
  | 'SELECTED_OBJECTS'
  | 'OBJECT_MODE'
  | 'EDIT_MESH';

export type OperatorSimAction =
  | 'NONE'
  | 'BEVEL_SMOOTH'
  | 'SUBDIVIDE'
  | 'ASSIGN_MATERIAL'
  | 'ALIGN_ORIGIN'
  | 'BATCH_RENAME'
  | 'EXPORT_SCENE';

export interface AddonOperator {
  id: string;
  idname: string; // e.g. object.smart_bevel
  className: string; // e.g. OBJECT_OT_smart_bevel
  label: string;
  description: string;
  icon: string;
  poll: OperatorPoll;
  register: boolean;
  undo: boolean;
  simAction: OperatorSimAction;
  codeBody: string;
}

export type PanelItemKind =
  | 'PROP'
  | 'OPERATOR'
  | 'LABEL'
  | 'SEPARATOR'
  | 'BOX_HEADER';

export interface PanelLayoutItem {
  id: string;
  kind: PanelItemKind;
  refId?: string; // property.id or operator.id
  text?: string; // for LABEL or BOX_HEADER or override text
  icon?: string;
  scaleY?: number;
  alert?: boolean;
  groupedInBox?: boolean;
}

export interface AddonPanel {
  idname: string; // e.g. VIEW3D_PT_blendforge_tools
  className: string;
  label: string;
  category: string; // N-Panel tab name
  spaceType: 'VIEW_3D' | 'NODE_EDITOR' | 'IMAGE_EDITOR' | 'PROPERTIES';
  regionType: 'UI' | 'TOOLS' | 'HEADER';
  context: 'objectmode' | 'mesh_edit' | 'shader' | 'all';
  items: PanelLayoutItem[];
}

export interface AddonKeymap {
  id: string;
  operatorId: string;
  key: string; // e.g. 'B', 'E', 'F1'
  ctrl: boolean;
  shift: boolean;
  alt: boolean;
  spaceType: 'VIEW_3D' | 'NODE_EDITOR' | 'EMPTY';
}

export interface AddonPreferencesConfig {
  enabled: boolean;
  defaultExportPath: string;
  autoApplyModifiers: boolean;
  showAdvancedTools: boolean;
}

export interface AddonMeta {
  name: string;
  slug: string;
  tagline: string;
  author: string;
  version: string; // "1.0.0"
  blenderMin: string; // "4.2.0"
  category: string;
  license: string;
  website: string;
  targetFormat: TargetFormat;
  packageLayout: PackageLayout;
}

export interface AddonProject {
  id: string;
  meta: AddonMeta;
  properties: AddonProperty[];
  operators: AddonOperator[];
  panel: AddonPanel;
  keymaps: AddonKeymap[];
  preferences: AddonPreferencesConfig;
  updatedAt: string;
}

export interface GeneratedFile {
  path: string;
  language: 'python' | 'toml';
  content: string;
  summary: string;
}

export interface ValidationIssue {
  id: string;
  severity: 'error' | 'warning';
  section: 'meta' | 'properties' | 'operators' | 'panel' | 'keymaps';
  message: string;
}
