import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { AddonOperator, AddonProject, AddonProperty } from '../types/addon';

interface ViewportPreviewProps {
  project: AddonProject;
}

interface SimSceneState {
  beveled: boolean;
  bevelAmount: number;
  subdivLevel: number;
  baseColor: string;
  originAtBase: boolean;
  rotationDeg: number;
  scaleMultiplier: number;
  infoLog: string;
}

export const ViewportPreview: React.FC<ViewportPreviewProps> = ({ project }) => {
  const [propValues, setPropValues] = useState<Record<string, unknown>>({});
  const [scene, setScene] = useState<SimSceneState>({
    beveled: false,
    bevelAmount: 0.08,
    subdivLevel: 0,
    baseColor: '#7A808A',
    originAtBase: false,
    rotationDeg: 32,
    scaleMultiplier: 1.0,
    infoLog: 'Ready — interact with N-Panel controls to test your add-on UI',
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });

  // Sync default property values when project changes
  useEffect(() => {
    const init: Record<string, unknown> = {};
    project.properties.forEach((p) => {
      init[p.id] = p.defaultValue;
    });
    setPropValues(init);
  }, [project.id, project.properties.length]);

  const getVal = (prop: AddonProperty) => {
    return propValues[prop.id] !== undefined ? propValues[prop.id] : prop.defaultValue;
  };

  const setVal = (propId: string, val: unknown) => {
    setPropValues((prev) => ({ ...prev, [propId]: val }));
  };

  // Live 3D Isometric Mesh Renderer on HTML5 Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Blender viewport background
    ctx.fillStyle = '#28292D';
    ctx.fillRect(0, 0, width, height);

    const cx = width * 0.48;
    const cy = height * 0.56;
    const rad = (scene.rotationDeg * Math.PI) / 180;
    const tilt = 0.55;

    const projectPt = (x: number, y: number, z: number): [number, number] => {
      const rx = x * Math.cos(rad) - y * Math.sin(rad);
      const ry = x * Math.sin(rad) + y * Math.cos(rad);
      const sx = cx + rx * 62 * scene.scaleMultiplier;
      const sy = cy - z * 62 * scene.scaleMultiplier + ry * 62 * tilt * scene.scaleMultiplier;
      return [sx, sy];
    };

    // Draw 3D grid floor
    ctx.lineWidth = 1;
    for (let i = -5; i <= 5; i++) {
      ctx.strokeStyle = i === 0 ? 'rgba(220, 75, 75, 0.45)' : 'rgba(255,255,255,0.06)';
      const [x1, y1] = projectPt(-5, i, -1);
      const [x2, y2] = projectPt(5, i, -1);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = i === 0 ? 'rgba(90, 195, 90, 0.45)' : 'rgba(255,255,255,0.06)';
      const [a1, b1] = projectPt(i, -5, -1);
      const [a2, b2] = projectPt(i, 5, -1);
      ctx.beginPath();
      ctx.moveTo(a1, b1);
      ctx.lineTo(a2, b2);
      ctx.stroke();
    }

    // Cube geometry with optional bevel inset / subdivision visual
    const s = 1.0;
    const inset = scene.beveled ? Math.min(0.22, scene.bevelAmount * 2.5) : 0;
    const verts: [number, number, number][] = [
      [-s, -s, -s],
      [s, -s, -s],
      [s, s, -s],
      [-s, s, -s],
      [-s + inset, -s + inset, s],
      [s - inset, -s + inset, s],
      [s - inset, s - inset, s],
      [-s + inset, s - inset, s],
    ];

    const p = verts.map(([x, y, z]) => projectPt(x, y, z));

    const faces: { idx: number[]; shade: number }[] = [
      { idx: [0, 1, 2, 3], shade: 0.65 },
      { idx: [4, 5, 6, 7], shade: 1.05 },
      { idx: [0, 1, 5, 4], shade: 0.85 },
      { idx: [1, 2, 6, 5], shade: 0.72 },
      { idx: [2, 3, 7, 6], shade: 0.9 },
      { idx: [3, 0, 4, 7], shade: 0.78 },
    ];

    // Sort faces back-to-front by average Y depth
    const depthOf = (idx: number[]) =>
      idx.reduce((acc, vi) => {
        const [vx, vy] = verts[vi];
        return acc + (vx * Math.sin(rad) + vy * Math.cos(rad));
      }, 0) / idx.length;

    const sortedFaces = [...faces].sort((a, b) => depthOf(a.idx) - depthOf(b.idx));

    sortedFaces.forEach(({ idx, shade }) => {
      ctx.beginPath();
      idx.forEach((vi, i) => {
        if (i === 0) ctx.moveTo(p[vi][0], p[vi][1]);
        else ctx.lineTo(p[vi][0], p[vi][1]);
      });
      ctx.closePath();
      ctx.fillStyle = shadeHex(scene.baseColor, shade);
      ctx.fill();

      // Active Blender orange selection outline
      ctx.strokeStyle = '#E87D0D';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    });

    // Subdivision wireframe overlay if subdivided
    if (scene.subdivLevel > 0) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 0.8;
      const [m0x, m0y] = projectPt(0, -s, -s);
      const [m1x, m1y] = projectPt(0, -s + inset, s);
      ctx.beginPath();
      ctx.moveTo(m0x, m0y);
      ctx.lineTo(m1x, m1y);
      ctx.stroke();

      const [h0x, h0y] = projectPt(-s, 0, -s);
      const [h1x, h1y] = projectPt(-s + inset, 0, s);
      ctx.beginPath();
      ctx.moveTo(h0x, h0y);
      ctx.lineTo(h1x, h1y);
      ctx.stroke();
    }

    // Object origin orange dot
    const [ox, oy] = projectPt(0, 0, scene.originAtBase ? -s : 0);
    ctx.beginPath();
    ctx.arc(ox, oy, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#E87D0D';
    ctx.fill();
    ctx.strokeStyle = '#141517';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }, [scene]);

  const executeSimOperator = (op: AddonOperator) => {
    const colorProp = project.properties.find((p) => p.type === 'COLOR');
    const bevelProp = project.properties.find((p) => p.name.includes('bevel') && p.type === 'FLOAT');
    const scaleProp = project.properties.find((p) => p.name.includes('scale') && p.type === 'FLOAT');

    setScene((prev) => {
      const next = { ...prev };
      if (op.simAction === 'BEVEL_SMOOTH') {
        next.beveled = true;
        next.bevelAmount = bevelProp ? Number(getVal(bevelProp)) : 0.04;
        next.infoLog = `bpy.ops.${op.idname}() -> Beveled mesh (width=${next.bevelAmount.toFixed(3)})`;
      } else if (op.simAction === 'SUBDIVIDE') {
        next.subdivLevel = 2;
        next.infoLog = `bpy.ops.${op.idname}() -> Added Subdivision Surface (Level 2)`;
      } else if (op.simAction === 'ASSIGN_MATERIAL') {
        if (colorProp) {
          const rgb = getVal(colorProp) as [number, number, number];
          next.baseColor = rgbToHex(rgb);
        } else {
          next.baseColor = '#E87D0D';
        }
        next.infoLog = `bpy.ops.${op.idname}() -> Assigned Principled BSDF material`;
      } else if (op.simAction === 'ALIGN_ORIGIN') {
        next.originAtBase = true;
        next.infoLog = `bpy.ops.${op.idname}() -> Snapped object origin to bounding box base`;
      } else if (op.simAction === 'EXPORT_SCENE') {
        next.infoLog = `bpy.ops.${op.idname}() -> Exported active selection as GLB`;
      } else {
        if (scaleProp) {
          next.scaleMultiplier = Math.max(0.4, Math.min(1.8, Number(getVal(scaleProp))));
        }
        next.infoLog = `bpy.ops.${op.idname}() -> Executed '${op.label}' {'FINISHED'}`;
      }
      return next;
    });
  };

  const resetViewport = () => {
    setScene({
      beveled: false,
      bevelAmount: 0.08,
      subdivLevel: 0,
      baseColor: '#7A808A',
      originAtBase: false,
      rotationDeg: 32,
      scaleMultiplier: 1.0,
      infoLog: 'Viewport scene reset to default Cube',
    });
  };

  const propMap = new Map(project.properties.map((p) => [p.id, p]));
  const opMap = new Map(project.operators.map((o) => [o.id, o]));

  // Group panel items into top-level & boxed blocks for faithful Blender N-panel rendering
  type RenderBlock =
    | { kind: 'single'; item: (typeof project.panel.items)[number] }
    | { kind: 'box'; header?: (typeof project.panel.items)[number]; children: (typeof project.panel.items) };

  const blocks: RenderBlock[] = [];
  let currentBox: { kind: 'box'; header?: (typeof project.panel.items)[number]; children: (typeof project.panel.items) } | null = null;

  project.panel.items.forEach((item) => {
    if (item.kind === 'BOX_HEADER') {
      currentBox = { kind: 'box', header: item, children: [] };
      blocks.push(currentBox);
    } else if (item.groupedInBox && currentBox) {
      currentBox.children.push(item);
    } else {
      currentBox = null;
      blocks.push({ kind: 'single', item });
    }
  });

  const renderPanelItem = (item: (typeof project.panel.items)[number]) => {
    if (item.kind === 'SEPARATOR') {
      return <div key={item.id} className="my-1.5 border-t border-[#3D3F45]" />;
    }
    if (item.kind === 'LABEL') {
      return (
        <div key={item.id} className="text-[11px] font-medium text-[#D1D5DB] pt-1">
          {item.text || 'Label'}
        </div>
      );
    }
    if (item.kind === 'PROP') {
      const prop = item.refId ? propMap.get(item.refId) : undefined;
      if (!prop) return null;
      const val = getVal(prop);

      if (prop.type === 'BOOL') {
        return (
          <label
            key={item.id}
            className="flex items-center gap-2 py-0.5 text-[11px] text-[#E5E7EB] cursor-pointer select-none"
          >
            <input
              type="checkbox"
              checked={Boolean(val)}
              onChange={(e) => setVal(prop.id, e.target.checked)}
              className="w-3.5 h-3.5 rounded accent-[#4772B3]"
            />
            <span className="truncate">{prop.label}</span>
          </label>
        );
      }

      if (prop.type === 'FLOAT' || prop.type === 'INT') {
        const min = prop.min ?? 0;
        const max = prop.max ?? (prop.type === 'INT' ? 10 : 1);
        const numVal = Number(val ?? min);
        const pct = Math.max(0, Math.min(100, ((numVal - min) / (max - min || 1)) * 100));

        return (
          <div key={item.id} className="space-y-0.5">
            <div className="relative h-5 rounded-[3px] bg-[#545454] border border-[#323336] overflow-hidden flex items-center justify-between px-2 text-[11px] text-white">
              <div
                className="absolute inset-y-0 left-0 bg-[#4772B3]"
                style={{ width: `${pct}%` }}
              />
              <span className="relative z-10 truncate pr-2">{prop.label}</span>
              <span className="relative z-10 font-mono text-[10px]">
                {prop.type === 'INT' ? Math.round(numVal) : numVal.toFixed(2)}
              </span>
              <input
                type="range"
                min={min}
                max={max}
                step={prop.type === 'INT' ? 1 : (max - min) / 100}
                value={numVal}
                onChange={(e) =>
                  setVal(
                    prop.id,
                    prop.type === 'INT' ? parseInt(e.target.value, 10) : parseFloat(e.target.value)
                  )
                }
                className="absolute inset-0 opacity-0 cursor-ew-resize z-20"
              />
            </div>
          </div>
        );
      }

      if (prop.type === 'ENUM') {
        return (
          <div key={item.id} className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-[#D1D5DB] truncate">{prop.label}</span>
            <select
              value={String(val)}
              onChange={(e) => setVal(prop.id, e.target.value)}
              className="px-2 py-1 text-[11px] rounded-[3px] bg-[#282828] border border-[#3D3F45] text-[#F3F4F6] max-w-[125px]"
            >
              {(prop.enumItems ?? []).map((ei) => (
                <option key={ei.identifier} value={ei.identifier}>
                  {ei.name}
                </option>
              ))}
            </select>
          </div>
        );
      }

      if (prop.type === 'COLOR') {
        const hex = rgbToHex(Array.isArray(val) ? (val as [number, number, number]) : [0.8, 0.4, 0.1]);
        return (
          <div key={item.id} className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-[#D1D5DB] truncate">{prop.label}</span>
            <input
              type="color"
              value={hex}
              onChange={(e) => {
                const rgb = hexToRgb(e.target.value);
                setVal(prop.id, rgb);
                setScene((prev) => ({ ...prev, baseColor: e.target.value }));
              }}
              className="w-16 h-5 rounded-[3px] border border-[#3D3F45] bg-transparent cursor-pointer"
            />
          </div>
        );
      }

      return (
        <div key={item.id} className="flex items-center justify-between gap-2 text-[11px]">
          <span className="text-[#D1D5DB] truncate">{prop.label}</span>
          <input
            type="text"
            value={String(val ?? '')}
            onChange={(e) => setVal(prop.id, e.target.value)}
            className="px-2 py-0.5 text-[11px] rounded-[3px] bg-[#1D1D1D] border border-[#3D3F45] text-[#F3F4F6] w-28"
          />
        </div>
      );
    }

    if (item.kind === 'OPERATOR') {
      const op = item.refId ? opMap.get(item.refId) : undefined;
      if (!op) return null;
      const heightPx = Math.round(24 * (item.scaleY || 1));
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => executeSimOperator(op)}
          style={{ minHeight: `${heightPx}px` }}
          className={`w-full px-2.5 py-1 rounded-[3px] border text-[11px] font-medium transition-colors cursor-pointer truncate ${
            item.alert
              ? 'bg-[#7F2D2D] border-[#993838] hover:bg-[#933535] text-white'
              : 'bg-[#545454] border-[#383838] hover:bg-[#646464] text-[#F3F4F6]'
          }`}
        >
          {item.text || op.label}
        </button>
      );
    }

    return null;
  };

  return (
    <div className="flex flex-col h-full bg-[#18191C] border-l border-[#2D3036]">
      {/* Blender Header Bar */}
      <div className="px-3.5 py-2 border-b border-[#2D3036] bg-[#1D1E22] flex items-center justify-between gap-2">
        <div className="text-xs font-medium text-[#D1D5DB] truncate">
          Live Viewport Preview · <span className="font-mono text-[#9CA3AF]">{project.panel.spaceType}</span>
        </div>
        <button
          type="button"
          onClick={resetViewport}
          title="Reset simulated 3D scene"
          className="inline-flex items-center gap-1 text-[11px] text-[#9CA3AF] hover:text-white cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      </div>

      {/* Viewport Canvas + N-Panel Split */}
      <div className="relative flex-1 min-h-[360px] flex overflow-hidden">
        {/* Interactive 3D Viewport */}
        <div
          className="flex-1 relative select-none cursor-grab active:cursor-grabbing"
          onMouseDown={(e) => {
            draggingRef.current = { active: true, lastX: e.clientX };
          }}
          onMouseMove={(e) => {
            if (!draggingRef.current.active) return;
            const dx = e.clientX - draggingRef.current.lastX;
            draggingRef.current.lastX = e.clientX;
            setScene((prev) => ({ ...prev, rotationDeg: prev.rotationDeg + dx * 0.7 }));
          }}
          onMouseUp={() => {
            draggingRef.current.active = false;
          }}
          onMouseLeave={() => {
            draggingRef.current.active = false;
          }}
        >
          <canvas ref={canvasRef} className="w-full h-full block" />
          <div className="absolute top-2.5 left-3 text-[11px] text-[#D1D5DB]/80 pointer-events-none">
            <div>User Perspective</div>
            <div className="text-[#9CA3AF] text-[10px]">Drag to orbit mesh</div>
          </div>
        </div>

        {/* Simulated Blender N-Panel */}
        <div className="w-[232px] shrink-0 bg-[#303030] border-l border-[#1E1E1E] flex flex-col">
          {/* N-Panel Tab Strip */}
          <div className="px-2 pt-2 border-b border-[#222222] flex items-center gap-1 text-[10px] text-[#9CA3AF] overflow-hidden">
            <span className="px-1.5 py-1">Item</span>
            <span className="px-1.5 py-1">Tool</span>
            <span className="px-2 py-1 rounded-t bg-[#3D3D3D] text-white font-medium truncate">
              {project.panel.category || 'Addon'}
            </span>
          </div>

          {/* Panel Accordion */}
          <div className="p-2.5 flex-1 overflow-y-auto space-y-2">
            <div className="rounded bg-[#393939] border border-[#2A2A2A] overflow-hidden">
              <div className="px-2.5 py-1.5 bg-[#424242] text-[11px] font-semibold text-[#F3F4F6] truncate">
                {project.panel.label}
              </div>
              <div className="p-2.5 space-y-2">
                {blocks.map((blk, bIdx) => {
                  if (blk.kind === 'single') {
                    return renderPanelItem(blk.item);
                  }
                  return (
                    <div
                      key={blk.header?.id || bIdx}
                      className="p-2 rounded bg-[#323232] border border-[#262626] space-y-1.5"
                    >
                      {blk.header?.text && (
                        <div className="text-[10px] font-semibold text-[#D1D5DB] pb-0.5">
                          {blk.header.text}
                        </div>
                      )}
                      {blk.children.map((ch) => renderPanelItem(ch))}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Blender Info Log Bar */}
      <div className="px-3.5 py-2 border-t border-[#2D3036] bg-[#141517] text-[11px] font-mono text-[#9CA3AF] truncate">
        {scene.infoLog}
      </div>
    </div>
  );
};

function rgbToHex(rgb: [number, number, number]): string {
  const toH = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n * 255)))
      .toString(16)
      .padStart(2, '0');
  return `#${toH(rgb[0])}${toH(rgb[1])}${toH(rgb[2])}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const c = hex.replace('#', '');
  return [
    parseInt(c.slice(0, 2), 16) / 255,
    parseInt(c.slice(2, 4), 16) / 255,
    parseInt(c.slice(4, 6), 16) / 255,
  ];
}

function shadeHex(hex: string, factor: number): string {
  const [r, g, b] = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v * factor * 255)));
  return `rgb(${clamp(r)}, ${clamp(g)}, ${clamp(b)})`;
}
