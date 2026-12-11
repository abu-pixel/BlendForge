import {
  AddonOperator,
  AddonProject,
  AddonProperty,
  GeneratedFile,
  OperatorPoll,
  PanelLayoutItem,
  ValidationIssue,
} from '../types/addon';

function pyStr(val: string): string {
  return JSON.stringify(val ?? '');
}

function parseVersionTuple(ver: string): [number, number, number] {
  const parts = ver
    .split('.')
    .map((p) => parseInt(p.replace(/[^0-9]/g, ''), 10))
    .filter((n) => !Number.isNaN(n));
  return [parts[0] ?? 1, parts[1] ?? 0, parts[2] ?? 0];
}

export function sanitizeIdentifier(raw: string, fallback = 'item'): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) return fallback;
  return /^[0-9]/.test(cleaned) ? `_${cleaned}` : cleaned;
}

export function deriveOperatorClassName(idname: string): string {
  const parts = idname.split('.');
  if (parts.length === 2) {
    return `${parts[0].toUpperCase()}_OT_${sanitizeIdentifier(parts[1], 'op')}`;
  }
  return `OBJECT_OT_${sanitizeIdentifier(idname, 'op')}`;
}

export function derivePanelClassName(category: string, label: string, space: string): string {
  const prefix = space === 'NODE_EDITOR' ? 'NODE' : space === 'IMAGE_EDITOR' ? 'IMAGE' : space === 'PROPERTIES' ? 'PROPERTIES' : 'VIEW3D';
  const suffix = sanitizeIdentifier(`${category}_${label}`, 'panel');
  return `${prefix}_PT_${suffix}`;
}

function generatePropertyLine(prop: AddonProperty): string {
  const args: string[] = [
    `name=${pyStr(prop.label)}`,
    `description=${pyStr(prop.description)}`,
  ];

  if (prop.type === 'FLOAT') {
    const def = typeof prop.defaultValue === 'number' ? prop.defaultValue : 0.0;
    args.push(`default=${Number.isInteger(def) ? `${def}.0` : def}`);
    if (prop.min !== undefined) args.push(`min=${Number.isInteger(prop.min) ? `${prop.min}.0` : prop.min}`);
    if (prop.max !== undefined) args.push(`max=${Number.isInteger(prop.max) ? `${prop.max}.0` : prop.max}`);
    if (prop.subtype && prop.subtype !== 'NONE') args.push(`subtype=${pyStr(prop.subtype)}`);
    return `    ${prop.name}: bpy.props.FloatProperty(\n        ${args.join(',\n        ')},\n    )`;
  }

  if (prop.type === 'INT') {
    const def = typeof prop.defaultValue === 'number' ? Math.round(prop.defaultValue) : 1;
    args.push(`default=${def}`);
    if (prop.min !== undefined) args.push(`min=${Math.round(prop.min)}`);
    if (prop.max !== undefined) args.push(`max=${Math.round(prop.max)}`);
    return `    ${prop.name}: bpy.props.IntProperty(\n        ${args.join(',\n        ')},\n    )`;
  }

  if (prop.type === 'BOOL') {
    const def = Boolean(prop.defaultValue) ? 'True' : 'False';
    args.push(`default=${def}`);
    return `    ${prop.name}: bpy.props.BoolProperty(\n        ${args.join(',\n        ')},\n    )`;
  }

  if (prop.type === 'STRING') {
    const def = typeof prop.defaultValue === 'string' ? prop.defaultValue : '';
    args.push(`default=${pyStr(def)}`);
    if (prop.subtype === 'FILE_PATH' || prop.subtype === 'DIR_PATH') {
      args.push(`subtype=${pyStr(prop.subtype)}`);
    }
    return `    ${prop.name}: bpy.props.StringProperty(\n        ${args.join(',\n        ')},\n    )`;
  }

  if (prop.type === 'COLOR') {
    const arr = Array.isArray(prop.defaultValue) ? prop.defaultValue : [0.8, 0.4, 0.1];
    args.push(`subtype='COLOR'`);
    args.push(`size=3`);
    args.push(`min=0.0`);
    args.push(`max=1.0`);
    args.push(`default=(${arr[0].toFixed(3)}, ${arr[1].toFixed(3)}, ${arr[2].toFixed(3)})`);
    return `    ${prop.name}: bpy.props.FloatVectorProperty(\n        ${args.join(',\n        ')},\n    )`;
  }

  // ENUM
  const items = prop.enumItems && prop.enumItems.length > 0
    ? prop.enumItems
    : [{ identifier: 'OPT_A', name: 'Option A', description: 'Default option' }];
  const itemsTuple = items
    .map((it) => `            (${pyStr(it.identifier)}, ${pyStr(it.name)}, ${pyStr(it.description)})`)
    .join(',\n');
  const def = typeof prop.defaultValue === 'string' && items.some((i) => i.identifier === prop.defaultValue)
    ? prop.defaultValue
    : items[0].identifier;
  args.push(`items=[\n${itemsTuple},\n        ]`);
  args.push(`default=${pyStr(def)}`);
  return `    ${prop.name}: bpy.props.EnumProperty(\n        ${args.join(',\n        ')},\n    )`;
}

function generatePollBody(poll: OperatorPoll): string | null {
  switch (poll) {
    case 'ACTIVE_OBJECT':
      return `return context.active_object is not None`;
    case 'ACTIVE_MESH':
      return `obj = context.active_object\n        return obj is not None and obj.type == 'MESH'`;
    case 'SELECTED_OBJECTS':
      return `return len(context.selected_objects) > 0`;
    case 'OBJECT_MODE':
      return `return context.mode == 'OBJECT'`;
    case 'EDIT_MESH':
      return `return context.mode == 'EDIT_MESH'`;
    default:
      return null;
  }
}

function generateOperatorClass(op: AddonOperator): string {
  const opts: string[] = [];
  if (op.register) opts.push("'REGISTER'");
  if (op.undo) opts.push("'UNDO'");
  const optsStr = opts.length > 0 ? `{${opts.join(', ')}}` : `{'REGISTER'}`;
  const pollLine = generatePollBody(op.poll);

  const indentedBody = op.codeBody
    .split('\n')
    .map((line) => (line.trim() === '' ? '' : `        ${line}`))
    .join('\n');

  const lines: string[] = [
    `class ${op.className}(bpy.types.Operator):`,
    `    """${op.description || op.label}"""`,
    `    bl_idname = ${pyStr(op.idname)}`,
    `    bl_label = ${pyStr(op.label)}`,
    `    bl_description = ${pyStr(op.description)}`,
    `    bl_options = ${optsStr}`,
    '',
  ];

  if (pollLine) {
    lines.push('    @classmethod');
    lines.push('    def poll(cls, context):');
    lines.push(`        ${pollLine}`);
    lines.push('');
  }

  lines.push('    def execute(self, context):');
  lines.push(indentedBody || `        self.report({'INFO'}, "Executed ${op.label}")\n        return {'FINISHED'}`);

  return lines.join('\n');
}

function generatePanelDrawLines(project: AddonProject): string[] {
  const lines: string[] = [
    '        layout = self.layout',
    '        props = context.scene.addon_props',
    '',
  ];

  let currentBoxVar: string | null = null;
  let boxCounter = 0;

  const propMap = new Map(project.properties.map((p) => [p.id, p]));
  const opMap = new Map(project.operators.map((o) => [o.id, o]));

  const emitItem = (item: PanelLayoutItem) => {
    if (item.kind === 'BOX_HEADER') {
      boxCounter += 1;
      currentBoxVar = `box_${boxCounter}`;
      lines.push(`        ${currentBoxVar} = layout.box()`);
      if (item.text) {
        const iconArg = item.icon && item.icon !== 'NONE' ? `, icon=${pyStr(item.icon)}` : '';
        lines.push(`        ${currentBoxVar}.label(text=${pyStr(item.text)}${iconArg})`);
      }
      return;
    }

    const target = item.groupedInBox && currentBoxVar ? currentBoxVar : 'layout';
    if (!item.groupedInBox) {
      currentBoxVar = null;
    }

    if (item.kind === 'SEPARATOR') {
      lines.push(`        ${target}.separator()`);
      return;
    }

    if (item.kind === 'LABEL') {
      const iconArg = item.icon && item.icon !== 'NONE' ? `, icon=${pyStr(item.icon)}` : '';
      lines.push(`        ${target}.label(text=${pyStr(item.text || 'Section')}${iconArg})`);
      return;
    }

    if (item.kind === 'PROP') {
      const prop = item.refId ? propMap.get(item.refId) : undefined;
      if (!prop) return;
      lines.push(`        ${target}.prop(props, ${pyStr(prop.name)})`);
      return;
    }

    if (item.kind === 'OPERATOR') {
      const op = item.refId ? opMap.get(item.refId) : undefined;
      if (!op) return;
      const iconName = item.icon && item.icon !== 'NONE' ? item.icon : op.icon;
      const iconArg = iconName && iconName !== 'NONE' ? `, icon=${pyStr(iconName)}` : '';
      const textArg = item.text ? `, text=${pyStr(item.text)}` : '';
      if (item.scaleY && item.scaleY !== 1) {
        const rowVar = `row_${item.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6)}`;
        lines.push(`        ${rowVar} = ${target}.row()`);
        lines.push(`        ${rowVar}.scale_y = ${item.scaleY.toFixed(1)}`);
        if (item.alert) {
          lines.push(`        ${rowVar}.alert = True`);
        }
        lines.push(`        ${rowVar}.operator(${pyStr(op.idname)}${textArg}${iconArg})`);
      } else {
        lines.push(`        ${target}.operator(${pyStr(op.idname)}${textArg}${iconArg})`);
      }
    }
  };

  project.panel.items.forEach(emitItem);

  if (project.panel.items.length === 0) {
    lines.push('        layout.label(text="No UI items configured")');
  }

  return lines;
}

function generatePanelClass(project: AddonProject): string {
  const p = project.panel;
  const lines: string[] = [
    `class ${p.className}(bpy.types.Panel):`,
    `    bl_label = ${pyStr(p.label)}`,
    `    bl_idname = ${pyStr(p.idname)}`,
    `    bl_space_type = ${pyStr(p.spaceType)}`,
    `    bl_region_type = ${pyStr(p.regionType)}`,
  ];

  if (p.regionType === 'UI') {
    lines.push(`    bl_category = ${pyStr(p.category)}`);
  }
  if (p.context && p.context !== 'all' && p.spaceType === 'VIEW_3D') {
    lines.push(`    bl_context = ${pyStr(p.context)}`);
  }

  lines.push('');
  lines.push('    def draw(self, context):');
  lines.push(...generatePanelDrawLines(project));
  return lines.join('\n');
}

function generatePreferencesClass(project: AddonProject): string {
  const pkgExpr = project.meta.packageLayout === 'modular_zip' ? '__package__' : '__name__';
  return `class ${project.meta.slug.toUpperCase()}_Preferences(bpy.types.AddonPreferences):
    bl_idname = ${pkgExpr}

    default_export_path: bpy.props.StringProperty(
        name="Default Export Path",
        subtype='DIR_PATH',
        default=${pyStr(project.preferences.defaultExportPath)},
    )
    auto_apply_modifiers: bpy.props.BoolProperty(
        name="Auto Apply Modifiers",
        default=${project.preferences.autoApplyModifiers ? 'True' : 'False'},
    )
    show_advanced_tools: bpy.props.BoolProperty(
        name="Show Advanced Options",
        default=${project.preferences.showAdvancedTools ? 'True' : 'False'},
    )

    def draw(self, context):
        layout = self.layout
        layout.prop(self, "default_export_path")
        layout.prop(self, "auto_apply_modifiers")
        layout.prop(self, "show_advanced_tools")`;
}

function generateManifestToml(project: AddonProject): string {
  const m = project.meta;
  return `schema_version = "1.0.0"

id = ${pyStr(m.slug)}
version = ${pyStr(m.version)}
name = ${pyStr(m.name)}
tagline = ${pyStr(m.tagline || m.name)}
maintainer = ${pyStr(m.author)}
type = "add-on"

blender_version_min = ${pyStr(m.blenderMin)}
license = [
  ${pyStr(`SPDX:${m.license}`)},
]
${m.website ? `website = ${pyStr(m.website)}\n` : ''}tags = [
  ${pyStr(m.category)},
]
`;
}

function generateBlInfoBlock(project: AddonProject): string {
  const m = project.meta;
  const v = parseVersionTuple(m.version);
  const b = parseVersionTuple(m.blenderMin);
  return `bl_info = {
    "name": ${pyStr(m.name)},
    "author": ${pyStr(m.author)},
    "version": (${v[0]}, ${v[1]}, ${v[2]}),
    "blender": (${b[0]}, ${b[1]}, ${b[2]}),
    "location": ${pyStr(`${m.category} > Sidebar (N) > ${project.panel.category}`)},
    "description": ${pyStr(m.tagline)},
    "category": ${pyStr(m.category)},
}`;
}

function generateKeymapBlock(project: AddonProject): string {
  const opMap = new Map(project.operators.map((o) => [o.id, o]));
  const validKeymaps = project.keymaps.filter((k) => opMap.has(k.operatorId));

  if (validKeymaps.length === 0) return '';

  const registrations = validKeymaps
    .map((km) => {
      const op = opMap.get(km.operatorId)!;
      const kmName = km.spaceType === 'NODE_EDITOR' ? 'Node Editor' : km.spaceType === 'EMPTY' ? 'Window' : '3D View';
      const args = [
        pyStr(op.idname),
        `type=${pyStr(km.key)}`,
        `value='PRESS'`,
        km.ctrl ? 'ctrl=True' : null,
        km.shift ? 'shift=True' : null,
        km.alt ? 'alt=True' : null,
      ]
        .filter(Boolean)
        .join(', ');
      return `        km = kc.keymaps.new(name=${pyStr(kmName)}, space_type=${pyStr(km.spaceType)})
        kmi = km.keymap_items.new(${args})
        addon_keymaps.append((km, kmi))`;
    })
    .join('\n');

  return `addon_keymaps = []


def register_keymaps():
    wm = bpy.context.window_manager
    kc = wm.keyconfigs.addon
    if kc:
${registrations}


def unregister_keymaps():
    for km, kmi in addon_keymaps:
        km.keymap_items.remove(kmi)
    addon_keymaps.clear()`;
}

export function generateAddonFiles(project: AddonProject): GeneratedFile[] {
  const files: GeneratedFile[] = [];
  const isExt = project.meta.targetFormat === 'extension_42';
  const isModular = project.meta.packageLayout === 'modular_zip';

  if (isExt) {
    files.push({
      path: 'blender_manifest.toml',
      language: 'toml',
      content: generateManifestToml(project),
      summary: 'Blender 4.2+ Extension metadata manifest',
    });
  }

  const propGroupClassName = `${project.meta.slug.toUpperCase()}_Properties`;
  const propsBody = project.properties.length > 0
    ? project.properties.map(generatePropertyLine).join('\n\n')
    : '    pass';

  const propGroupCode = `class ${propGroupClassName}(bpy.types.PropertyGroup):\n${propsBody}`;
  const operatorsCode = project.operators.map(generateOperatorClass).join('\n\n\n');
  const panelCode = generatePanelClass(project);
  const prefsCode = project.preferences.enabled ? generatePreferencesClass(project) : '';
  const keymapCode = generateKeymapBlock(project);

  if (!isModular) {
    // Single file output: __init__.py for Extension, or <slug>.py for Classic
    const singleFileName = isExt ? '__init__.py' : `${project.meta.slug}.py`;
    const classNames = [
      propGroupClassName,
      ...project.operators.map((o) => o.className),
      project.panel.className,
      ...(project.preferences.enabled ? [`${project.meta.slug.toUpperCase()}_Preferences`] : []),
    ];

    const sections: string[] = [];
    if (!isExt) {
      sections.push(generateBlInfoBlock(project));
    }
    sections.push('import bpy');
    sections.push(propGroupCode);
    if (operatorsCode) sections.push(operatorsCode);
    sections.push(panelCode);
    if (prefsCode) sections.push(prefsCode);
    if (keymapCode) sections.push(keymapCode);

    const regLines = [
      `classes = (\n    ${classNames.join(',\n    ')},\n)`,
      '',
      'def register():',
      '    for cls in classes:',
      '        bpy.utils.register_class(cls)',
      `    bpy.types.Scene.addon_props = bpy.props.PointerProperty(type=${propGroupClassName})`,
      ...(keymapCode ? ['    register_keymaps()'] : []),
      '',
      'def unregister():',
      ...(keymapCode ? ['    unregister_keymaps()'] : []),
      '    del bpy.types.Scene.addon_props',
      '    for cls in reversed(classes):',
      '        bpy.utils.unregister_class(cls)',
      '',
      'if __name__ == "__main__":',
      '    register()',
    ].join('\n');

    sections.push(regLines);

    files.push({
      path: singleFileName,
      language: 'python',
      content: sections.join('\n\n\n') + '\n',
      summary: isExt ? 'Single-file extension entry module' : 'Self-contained single-file Blender add-on',
    });

    return files;
  }

  // Modular ZIP package
  const prefix = isExt ? '' : `${project.meta.slug}/`;

  files.push({
    path: `${prefix}properties.py`,
    language: 'python',
    content: `import bpy\n\n\n${propGroupCode}\n\n\ndef register():\n    bpy.utils.register_class(${propGroupClassName})\n    bpy.types.Scene.addon_props = bpy.props.PointerProperty(type=${propGroupClassName})\n\n\ndef unregister():\n    del bpy.types.Scene.addon_props\n    bpy.utils.unregister_class(${propGroupClassName})\n`,
    summary: 'Scene PropertyGroup definitions',
  });

  const opClassTuple = project.operators.map((o) => `    ${o.className},`).join('\n');
  files.push({
    path: `${prefix}operators.py`,
    language: 'python',
    content: `import bpy\n\n\n${operatorsCode || '# Add operators here'}\n\n\nclasses = (\n${opClassTuple}\n)\n\n\ndef register():\n    for cls in classes:\n        bpy.utils.register_class(cls)\n\n\ndef unregister():\n    for cls in reversed(classes):\n        bpy.utils.unregister_class(cls)\n`,
    summary: 'Blender Operator implementations',
  });

  files.push({
    path: `${prefix}panels.py`,
    language: 'python',
    content: `import bpy\n\n\n${panelCode}\n\n\ndef register():\n    bpy.utils.register_class(${project.panel.className})\n\n\ndef unregister():\n    bpy.utils.unregister_class(${project.panel.className})\n`,
    summary: 'Sidebar / UI Panel layout definitions',
  });

  if (project.preferences.enabled) {
    const prefClass = `${project.meta.slug.toUpperCase()}_Preferences`;
    files.push({
      path: `${prefix}preferences.py`,
      language: 'python',
      content: `import bpy\n\n\n${prefsCode}\n\n\ndef register():\n    bpy.utils.register_class(${prefClass})\n\n\ndef unregister():\n    bpy.utils.unregister_class(${prefClass})\n`,
      summary: 'User AddonPreferences configuration UI',
    });
  }

  if (keymapCode) {
    files.push({
      path: `${prefix}keymaps.py`,
      language: 'python',
      content: `import bpy\n\n\n${keymapCode}\n\n\ndef register():\n    register_keymaps()\n\n\ndef unregister():\n    unregister_keymaps()\n`,
      summary: 'Keyboard shortcut bindings',
    });
  }

  const modules = [
    'properties',
    'operators',
    'panels',
    ...(project.preferences.enabled ? ['preferences'] : []),
    ...(keymapCode ? ['keymaps'] : []),
  ];

  const initHeader = !isExt ? `${generateBlInfoBlock(project)}\n\n` : '';
  const initContent = `${initHeader}from . import (\n    ${modules.join(',\n    ')},\n)\n\nmodules = (\n    ${modules.join(',\n    ')},\n)\n\n\ndef register():\n    for mod in modules:\n        mod.register()\n\n\ndef unregister():\n    for mod in reversed(modules):\n        mod.unregister()\n`;

  files.push({
    path: `${prefix}__init__.py`,
    language: 'python',
    content: initContent,
    summary: 'Add-on package initializer & module registry',
  });

  return files;
}

export function validateProject(project: AddonProject): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!project.meta.name.trim()) {
    issues.push({ id: 'v_name', severity: 'error', section: 'meta', message: 'Add-on Name is required.' });
  }
  if (!/^[a-z][a-z0-9_]*$/.test(project.meta.slug)) {
    issues.push({
      id: 'v_slug',
      severity: 'error',
      section: 'meta',
      message: 'Module Slug must be lowercase snake_case starting with a letter.',
    });
  }
  if (!/^\d+\.\d+\.\d+$/.test(project.meta.version)) {
    issues.push({
      id: 'v_ver',
      severity: 'warning',
      section: 'meta',
      message: 'Version should follow semantic versioning (e.g. 1.0.0).',
    });
  }
  if (project.meta.targetFormat === 'extension_42' && parseFloat(project.meta.blenderMin) < 4.2) {
    issues.push({
      id: 'v_bmin',
      severity: 'warning',
      section: 'meta',
      message: 'Blender Extensions require Blender 4.2.0 or higher.',
    });
  }

  const seenPropNames = new Set<string>();
  project.properties.forEach((p) => {
    if (!/^[a-z_][a-z0-9_]*$/.test(p.name)) {
      issues.push({
        id: `v_prop_${p.id}`,
        severity: 'error',
        section: 'properties',
        message: `Property "${p.label}" has invalid Python identifier "${p.name}".`,
      });
    }
    if (seenPropNames.has(p.name)) {
      issues.push({
        id: `v_prop_dup_${p.id}`,
        severity: 'error',
        section: 'properties',
        message: `Duplicate property identifier "${p.name}".`,
      });
    }
    seenPropNames.add(p.name);
  });

  const seenOpIdnames = new Set<string>();
  project.operators.forEach((op) => {
    if (!/^[a-z0-9_]+\.[a-z0-9_]+$/.test(op.idname)) {
      issues.push({
        id: `v_op_${op.id}`,
        severity: 'error',
        section: 'operators',
        message: `Operator "${op.label}" bl_idname "${op.idname}" must use lowercase "category.name" format.`,
      });
    }
    if (seenOpIdnames.has(op.idname)) {
      issues.push({
        id: `v_op_dup_${op.id}`,
        severity: 'error',
        section: 'operators',
        message: `Duplicate operator bl_idname "${op.idname}".`,
      });
    }
    seenOpIdnames.add(op.idname);
  });

  if (!project.panel.category.trim() && project.panel.regionType === 'UI') {
    issues.push({
      id: 'v_panel_cat',
      severity: 'warning',
      section: 'panel',
      message: 'Sidebar N-Panel tab category should not be empty.',
    });
  }

  const propIds = new Set(project.properties.map((p) => p.id));
  const opIds = new Set(project.operators.map((o) => o.id));
  project.panel.items.forEach((it) => {
    if (it.kind === 'PROP' && (!it.refId || !propIds.has(it.refId))) {
      issues.push({
        id: `v_pitem_${it.id}`,
        severity: 'warning',
        section: 'panel',
        message: 'A Property row in the UI Panel references a deleted property.',
      });
    }
    if (it.kind === 'OPERATOR' && (!it.refId || !opIds.has(it.refId))) {
      issues.push({
        id: `v_oitem_${it.id}`,
        severity: 'warning',
        section: 'panel',
        message: 'An Operator button in the UI Panel references a deleted operator.',
      });
    }
  });

  project.keymaps.forEach((km) => {
    if (!opIds.has(km.operatorId)) {
      issues.push({
        id: `v_km_${km.id}`,
        severity: 'warning',
        section: 'keymaps',
        message: `Shortcut "${km.key}" references a deleted operator.`,
      });
    }
  });

  return issues;
}
