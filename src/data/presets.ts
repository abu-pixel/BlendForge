import { AddonProject } from '../types/addon';

export const BLENDER_CATEGORIES = [
  '3D View',
  'Object',
  'Mesh',
  'Material',
  'Node',
  'Render',
  'Import-Export',
  'Animation',
  'Rigging',
  'UV',
  'System',
];

export const SPDX_LICENSES = [
  'GPL-3.0-or-later',
  'GPL-2.0-or-later',
  'MIT',
  'Apache-2.0',
];

export const BLENDER_MIN_VERSIONS = [
  '4.2.0',
  '4.1.0',
  '4.0.0',
  '3.6.0',
  '3.3.0',
];

export const BLENDER_ICONS: { value: string; label: string }[] = [
  { value: 'NONE', label: 'No Icon' },
  { value: 'MESH_CUBE', label: 'Mesh Cube' },
  { value: 'MOD_BEVEL', label: 'Bevel Modifier' },
  { value: 'MOD_SUBSURF', label: 'Subdivision Surface' },
  { value: 'MATERIAL', label: 'Material Sphere' },
  { value: 'SHADING_RENDERED', label: 'Rendered Shading' },
  { value: 'NODETREE', label: 'Node Tree' },
  { value: 'OBJECT_ORIGIN', label: 'Object Origin' },
  { value: 'EXPORT', label: 'Export' },
  { value: 'IMPORT', label: 'Import' },
  { value: 'PLAY', label: 'Play / Execute' },
  { value: 'SETTINGS', label: 'Settings' },
  { value: 'PREFERENCES', label: 'Preferences' },
  { value: 'CHECKMARK', label: 'Checkmark' },
  { value: 'TRASH', label: 'Cleanup / Trash' },
  { value: 'LIGHT', label: 'Light' },
  { value: 'CAMERA_DATA', label: 'Camera' },
  { value: 'OUTLINER_COLLECTION', label: 'Collection' },
  { value: 'UV', label: 'UV Editor' },
  { value: 'ARMATURE_DATA', label: 'Armature' },
];

export const KEYMAP_KEYS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
  'F5', 'F6', 'F7', 'F8', 'F9', 'ACCENT_GRAVE',
];

export interface OperatorSnippet {
  id: string;
  title: string;
  summary: string;
  code: string;
}

export const OPERATOR_SNIPPETS: OperatorSnippet[] = [
  {
    id: 'bevel_smooth',
    title: 'Add Bevel & Weighted Normal',
    summary: 'Applies a non-destructive bevel modifier and auto-smooths normals on selected meshes.',
    code: `props = context.scene.addon_props
count = 0
for obj in context.selected_objects:
    if obj.type != 'MESH':
        continue
    bev = obj.modifiers.get("QuickBevel") or obj.modifiers.new("QuickBevel", 'BEVEL')
    bev.width = props.bevel_width if hasattr(props, "bevel_width") else 0.02
    bev.segments = props.bevel_segments if hasattr(props, "bevel_segments") else 3
    bev.limit_method = 'ANGLE'
    if hasattr(obj.data, "shade_smooth"):
        obj.data.shade_smooth()
    count += 1

self.report({'INFO'}, f"Beveled {count} mesh object(s)")
return {'FINISHED'}`,
  },
  {
    id: 'pbr_material',
    title: 'Create & Assign Principled BSDF',
    summary: 'Builds a Principled BSDF shader node network and assigns it to the active mesh.',
    code: `props = context.scene.addon_props
obj = context.active_object
if not obj or obj.type != 'MESH':
    self.report({'WARNING'}, "Select a mesh object first")
    return {'CANCELLED'}

mat_name = getattr(props, "material_name", "Studio_Material")
mat = bpy.data.materials.get(mat_name) or bpy.data.materials.new(name=mat_name)
mat.use_nodes = True
bsdf = mat.node_tree.nodes.get("Principled BSDF")
if bsdf:
    color = getattr(props, "base_color", (0.85, 0.45, 0.12))
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = getattr(props, "roughness", 0.35)
    bsdf.inputs["Metallic"].default_value = getattr(props, "metallic", 0.15)

if obj.data.materials:
    obj.data.materials[0] = mat
else:
    obj.data.materials.append(mat)

self.report({'INFO'}, f"Assigned '{mat.name}' to '{obj.name}'")
return {'FINISHED'}`,
  },
  {
    id: 'bmesh_cleanup',
    title: 'BMesh Remove Doubles & Recalc Normals',
    summary: 'Runs a BMesh pass to merge overlapping vertices and fix inverted face normals.',
    code: `import bmesh

count = 0
for obj in context.selected_objects:
    if obj.type != 'MESH':
        continue
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0001)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()
    count += 1

self.report({'INFO'}, f"Cleaned geometry on {count} object(s)")
return {'FINISHED'}`,
  },
  {
    id: 'origin_bottom',
    title: 'Snap Origin to Bounding Box Base',
    summary: 'Moves each selected object origin to the bottom center of its world bounding box.',
    code: `from mathutils import Vector

saved_cursor = context.scene.cursor.location.copy()
count = 0
for obj in context.selected_objects:
    if obj.type != 'MESH':
        continue
    bbox = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    min_z = min(v.z for v in bbox)
    center_x = sum(v.x for v in bbox) / 8.0
    center_y = sum(v.y for v in bbox) / 8.0
    context.scene.cursor.location = Vector((center_x, center_y, min_z))
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    context.view_layer.objects.active = obj
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    count += 1

context.scene.cursor.location = saved_cursor
self.report({'INFO'}, f"Snapped origin to base on {count} object(s)")
return {'FINISHED'}`,
  },
  {
    id: 'gltf_export',
    title: 'Export Selected as GLB',
    summary: 'Exports the current selection to a compressed GLB file with modifiers applied.',
    code: `import os

props = context.scene.addon_props
out_dir = bpy.path.abspath(getattr(props, "export_folder", "//exports"))
os.makedirs(out_dir, exist_ok=True)
active = context.active_object
filename = f"{active.name if active else 'scene'}.glb"
filepath = os.path.join(out_dir, filename)

bpy.ops.export_scene.gltf(
    filepath=filepath,
    export_format='GLB',
    use_selection=True,
    export_apply=True,
)
self.report({'INFO'}, f"Exported GLB to {filepath}")
return {'FINISHED'}`,
  },
];

export const STARTER_TEMPLATES: AddonProject[] = [
  {
    id: 'tpl_hard_surface',
    meta: {
      name: 'HardSurface QuickKit',
      slug: 'hardsurface_quickkit',
      tagline: 'Non-destructive bevel, subdivision, and origin tools in the 3D Viewport N-Panel',
      author: 'Studio Artist',
      version: '1.2.0',
      blenderMin: '4.2.0',
      category: '3D View',
      license: 'GPL-3.0-or-later',
      website: 'https://extensions.blender.org',
      targetFormat: 'extension_42',
      packageLayout: 'modular_zip',
    },
    properties: [
      {
        id: 'prop_bevel_width',
        name: 'bevel_width',
        label: 'Bevel Width',
        description: 'Offset width for procedural hard-surface bevels',
        type: 'FLOAT',
        subtype: 'DISTANCE',
        defaultValue: 0.025,
        min: 0.001,
        max: 0.5,
        step: 0.005,
      },
      {
        id: 'prop_bevel_segments',
        name: 'bevel_segments',
        label: 'Segments',
        description: 'Number of bevel edge segments',
        type: 'INT',
        subtype: 'NONE',
        defaultValue: 3,
        min: 1,
        max: 12,
        step: 1,
      },
      {
        id: 'prop_auto_smooth',
        name: 'auto_smooth',
        label: 'Shade Smooth',
        description: 'Automatically enable smooth shading after adding modifiers',
        type: 'BOOL',
        subtype: 'NONE',
        defaultValue: true,
      },
      {
        id: 'prop_shading_mode',
        name: 'shading_preset',
        label: 'Workflow Preset',
        description: 'Choose target modifier stack preset',
        type: 'ENUM',
        subtype: 'NONE',
        defaultValue: 'BEVEL',
        enumItems: [
          { identifier: 'BEVEL', name: 'Chamfer & Bevel', description: 'Sharp mechanical edges' },
          { identifier: 'SUBD', name: 'Subdivision Ready', description: 'Smooth organic curvature' },
          { identifier: 'CLEAN', name: 'Low-Poly Bake', description: 'Preserve hard normals' },
        ],
      },
    ],
    operators: [
      {
        id: 'op_apply_bevel',
        idname: 'object.quickkit_bevel',
        className: 'OBJECT_OT_quickkit_bevel',
        label: 'Add Smart Bevel',
        description: 'Attach a tuned Bevel modifier to all selected mesh objects',
        icon: 'MOD_BEVEL',
        poll: 'SELECTED_OBJECTS',
        register: true,
        undo: true,
        simAction: 'BEVEL_SMOOTH',
        codeBody: OPERATOR_SNIPPETS[0].code,
      },
      {
        id: 'op_add_subdiv',
        idname: 'object.quickkit_subdiv',
        className: 'OBJECT_OT_quickkit_subdiv',
        label: 'Add Subsurf (Lv 2)',
        description: 'Add a Subdivision Surface modifier with viewport level 2',
        icon: 'MOD_SUBSURF',
        poll: 'ACTIVE_MESH',
        register: true,
        undo: true,
        simAction: 'SUBDIVIDE',
        codeBody: `count = 0
for obj in context.selected_objects:
    if obj.type != 'MESH':
        continue
    sub = obj.modifiers.get("QuickSubdiv") or obj.modifiers.new("QuickSubdiv", 'SUBSURF')
    sub.levels = 2
    sub.render_levels = 2
    count += 1

self.report({'INFO'}, f"Added Subdivision Surface to {count} mesh(es)")
return {'FINISHED'}`,
      },
      {
        id: 'op_snap_origin',
        idname: 'object.quickkit_origin_base',
        className: 'OBJECT_OT_quickkit_origin_base',
        label: 'Origin to Base',
        description: 'Move origin to bottom center of world bounding box',
        icon: 'OBJECT_ORIGIN',
        poll: 'SELECTED_OBJECTS',
        register: true,
        undo: true,
        simAction: 'ALIGN_ORIGIN',
        codeBody: OPERATOR_SNIPPETS[3].code,
      },
    ],
    panel: {
      idname: 'VIEW3D_PT_quickkit_main',
      className: 'VIEW3D_PT_quickkit_main',
      label: 'HardSurface QuickKit',
      category: 'QuickKit',
      spaceType: 'VIEW_3D',
      regionType: 'UI',
      context: 'objectmode',
      items: [
        { id: 'item_box_1', kind: 'BOX_HEADER', text: 'Modifier Parameters', icon: 'SETTINGS', groupedInBox: false },
        { id: 'item_p1', kind: 'PROP', refId: 'prop_shading_mode', groupedInBox: true },
        { id: 'item_p2', kind: 'PROP', refId: 'prop_bevel_width', groupedInBox: true },
        { id: 'item_p3', kind: 'PROP', refId: 'prop_bevel_segments', groupedInBox: true },
        { id: 'item_p4', kind: 'PROP', refId: 'prop_auto_smooth', groupedInBox: true },
        { id: 'item_sep', kind: 'SEPARATOR', groupedInBox: false },
        { id: 'item_lbl', kind: 'LABEL', text: 'Mesh Actions', icon: 'MESH_CUBE', groupedInBox: false },
        { id: 'item_o1', kind: 'OPERATOR', refId: 'op_apply_bevel', scaleY: 1.4, groupedInBox: false },
        { id: 'item_o2', kind: 'OPERATOR', refId: 'op_add_subdiv', scaleY: 1.1, groupedInBox: false },
        { id: 'item_o3', kind: 'OPERATOR', refId: 'op_snap_origin', scaleY: 1.1, groupedInBox: false },
      ],
    },
    keymaps: [
      {
        id: 'km_1',
        operatorId: 'op_apply_bevel',
        key: 'B',
        ctrl: true,
        shift: true,
        alt: false,
        spaceType: 'VIEW_3D',
      },
    ],
    preferences: {
      enabled: true,
      defaultExportPath: '//exports',
      autoApplyModifiers: false,
      showAdvancedTools: true,
    },
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'tpl_pbr_studio',
    meta: {
      name: 'PBR Shader Architect',
      slug: 'pbr_shader_architect',
      tagline: 'Generate and assign calibrated Principled BSDF materials directly from the 3D View',
      author: 'LookDev Lab',
      version: '1.0.0',
      blenderMin: '4.2.0',
      category: 'Material',
      license: 'GPL-3.0-or-later',
      website: 'https://extensions.blender.org',
      targetFormat: 'extension_42',
      packageLayout: 'modular_zip',
    },
    properties: [
      {
        id: 'prop_mat_name',
        name: 'material_name',
        label: 'Material Name',
        description: 'Target material datablock name',
        type: 'STRING',
        subtype: 'NONE',
        defaultValue: 'Anodized_Copper',
      },
      {
        id: 'prop_base_color',
        name: 'base_color',
        label: 'Base Color',
        description: 'Linear RGB albedo tint',
        type: 'COLOR',
        subtype: 'COLOR',
        defaultValue: [0.91, 0.49, 0.05],
      },
      {
        id: 'prop_roughness',
        name: 'roughness',
        label: 'Roughness',
        description: 'Microsurface roughness factor',
        type: 'FLOAT',
        subtype: 'FACTOR',
        defaultValue: 0.28,
        min: 0.0,
        max: 1.0,
        step: 0.02,
      },
      {
        id: 'prop_metallic',
        name: 'metallic',
        label: 'Metallic',
        description: 'Conductor vs dielectric blend',
        type: 'FLOAT',
        subtype: 'FACTOR',
        defaultValue: 0.85,
        min: 0.0,
        max: 1.0,
        step: 0.05,
      },
    ],
    operators: [
      {
        id: 'op_build_mat',
        idname: 'material.build_pbr_shader',
        className: 'MATERIAL_OT_build_pbr_shader',
        label: 'Build & Assign PBR',
        description: 'Create Principled BSDF material and assign to active mesh',
        icon: 'MATERIAL',
        poll: 'ACTIVE_MESH',
        register: true,
        undo: true,
        simAction: 'ASSIGN_MATERIAL',
        codeBody: OPERATOR_SNIPPETS[1].code,
      },
    ],
    panel: {
      idname: 'VIEW3D_PT_pbr_architect',
      className: 'VIEW3D_PT_pbr_architect',
      label: 'PBR Shader Architect',
      category: 'LookDev',
      spaceType: 'VIEW_3D',
      regionType: 'UI',
      context: 'objectmode',
      items: [
        { id: 'pbr_1', kind: 'BOX_HEADER', text: 'BSDF Surface Values', icon: 'SHADING_RENDERED', groupedInBox: false },
        { id: 'pbr_2', kind: 'PROP', refId: 'prop_mat_name', groupedInBox: true },
        { id: 'pbr_3', kind: 'PROP', refId: 'prop_base_color', groupedInBox: true },
        { id: 'pbr_4', kind: 'PROP', refId: 'prop_roughness', groupedInBox: true },
        { id: 'pbr_5', kind: 'PROP', refId: 'prop_metallic', groupedInBox: true },
        { id: 'pbr_6', kind: 'SEPARATOR', groupedInBox: false },
        { id: 'pbr_7', kind: 'OPERATOR', refId: 'op_build_mat', scaleY: 1.4, groupedInBox: false },
      ],
    },
    keymaps: [],
    preferences: {
      enabled: false,
      defaultExportPath: '//materials',
      autoApplyModifiers: true,
      showAdvancedTools: false,
    },
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'tpl_asset_pipeline',
    meta: {
      name: 'Pipeline GLB Exporter',
      slug: 'pipeline_glb_exporter',
      tagline: 'Batch cleanup and one-click GLB export pipeline for game engines',
      author: 'TechArt Pipeline',
      version: '2.1.0',
      blenderMin: '3.6.0',
      category: 'Import-Export',
      license: 'MIT',
      website: '',
      targetFormat: 'legacy_addon',
      packageLayout: 'single_file',
    },
    properties: [
      {
        id: 'prop_export_dir',
        name: 'export_folder',
        label: 'Output Folder',
        description: 'Destination directory for exported GLB binaries',
        type: 'STRING',
        subtype: 'DIR_PATH',
        defaultValue: '//exports',
      },
      {
        id: 'prop_apply_xform',
        name: 'apply_transforms',
        label: 'Apply Scale & Rotation',
        description: 'Freeze object transforms before exporting',
        type: 'BOOL',
        subtype: 'NONE',
        defaultValue: true,
      },
    ],
    operators: [
      {
        id: 'op_clean_mesh',
        idname: 'mesh.pipeline_cleanup',
        className: 'MESH_OT_pipeline_cleanup',
        label: 'Clean Doubles & Normals',
        description: 'Merge close vertices and recalculate face normals',
        icon: 'CHECKMARK',
        poll: 'SELECTED_OBJECTS',
        register: true,
        undo: true,
        simAction: 'BATCH_RENAME',
        codeBody: OPERATOR_SNIPPETS[2].code,
      },
      {
        id: 'op_export_glb',
        idname: 'export_scene.pipeline_glb',
        className: 'EXPORT_SCENE_OT_pipeline_glb',
        label: 'Export Selected GLB',
        description: 'Export selected objects as compressed binary GLTF',
        icon: 'EXPORT',
        poll: 'SELECTED_OBJECTS',
        register: true,
        undo: false,
        simAction: 'EXPORT_SCENE',
        codeBody: OPERATOR_SNIPPETS[4].code,
      },
    ],
    panel: {
      idname: 'VIEW3D_PT_pipeline_export',
      className: 'VIEW3D_PT_pipeline_export',
      label: 'Game Asset Exporter',
      category: 'Pipeline',
      spaceType: 'VIEW_3D',
      regionType: 'UI',
      context: 'objectmode',
      items: [
        { id: 'exp_1', kind: 'PROP', refId: 'prop_export_dir', groupedInBox: false },
        { id: 'exp_2', kind: 'PROP', refId: 'prop_apply_xform', groupedInBox: false },
        { id: 'exp_3', kind: 'SEPARATOR', groupedInBox: false },
        { id: 'exp_4', kind: 'OPERATOR', refId: 'op_clean_mesh', scaleY: 1.1, groupedInBox: false },
        { id: 'exp_5', kind: 'OPERATOR', refId: 'op_export_glb', scaleY: 1.5, groupedInBox: false },
      ],
    },
    keymaps: [
      {
        id: 'km_exp',
        operatorId: 'op_export_glb',
        key: 'E',
        ctrl: true,
        shift: true,
        alt: false,
        spaceType: 'VIEW_3D',
      },
    ],
    preferences: {
      enabled: true,
      defaultExportPath: '//exports',
      autoApplyModifiers: true,
      showAdvancedTools: false,
    },
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'tpl_blank',
    meta: {
      name: 'Minimal Custom Add-on',
      slug: 'minimal_custom_addon',
      tagline: 'Clean starter scaffold with a single operator and N-Panel tab',
      author: 'Developer',
      version: '1.0.0',
      blenderMin: '4.2.0',
      category: '3D View',
      license: 'GPL-3.0-or-later',
      website: '',
      targetFormat: 'extension_42',
      packageLayout: 'single_file',
    },
    properties: [
      {
        id: 'prop_scale_factor',
        name: 'scale_factor',
        label: 'Scale Factor',
        description: 'Uniform scale multiplier',
        type: 'FLOAT',
        subtype: 'FACTOR',
        defaultValue: 1.25,
        min: 0.1,
        max: 5.0,
        step: 0.05,
      },
    ],
    operators: [
      {
        id: 'op_hello',
        idname: 'object.hello_scale',
        className: 'OBJECT_OT_hello_scale',
        label: 'Apply Scale Factor',
        description: 'Scale active object by configured factor',
        icon: 'PLAY',
        poll: 'ACTIVE_OBJECT',
        register: true,
        undo: true,
        simAction: 'NONE',
        codeBody: `props = context.scene.addon_props
obj = context.active_object
obj.scale *= props.scale_factor
self.report({'INFO'}, f"Scaled '{obj.name}' by {props.scale_factor:.2f}x")
return {'FINISHED'}`,
      },
    ],
    panel: {
      idname: 'VIEW3D_PT_minimal_addon',
      className: 'VIEW3D_PT_minimal_addon',
      label: 'Custom Tools',
      category: 'Custom',
      spaceType: 'VIEW_3D',
      regionType: 'UI',
      context: 'objectmode',
      items: [
        { id: 'min_1', kind: 'PROP', refId: 'prop_scale_factor', groupedInBox: false },
        { id: 'min_2', kind: 'OPERATOR', refId: 'op_hello', scaleY: 1.3, groupedInBox: false },
      ],
    },
    keymaps: [],
    preferences: {
      enabled: false,
      defaultExportPath: '//output',
      autoApplyModifiers: false,
      showAdvancedTools: false,
    },
    updatedAt: new Date().toISOString(),
  },
];
