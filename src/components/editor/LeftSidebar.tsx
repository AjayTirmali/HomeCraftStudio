"use client";

import React, { useMemo, useState } from "react";
import { useHouseStore } from "@/store/houseStore";
import { useEditorStore, type EditorTool } from "@/store/editorStore";
import {
  FURNITURE_CATALOG,
  catalogDimensionsInUnit,
} from "@/features/furniture/furnitureCatalog";
import { validateHousePlan } from "@/features/measurements/validationEngine";
import { calculatePolygonBounds } from "@/lib/geometry/polygon";
import type { FurnitureCategory, RoomType } from "@/types/architecture";
import {
  AlertTriangle,
  Armchair,
  Box,
  DoorOpen,
  Grid3X3,
  Hand,
  Info,
  Layers,
  LayoutGrid,
  MousePointer2,
  Pentagon,
  Plus,
  Ruler,
  Sliders,
  Square,
  TrendingUp,
  Upload,
  Wrench,
} from "lucide-react";

const ROOM_PRESETS: {
  type: RoomType;
  label: string;
  wFt: number;
  lFt: number;
}[] = [
  { type: "living", label: "Living Room", wFt: 16, lFt: 14 },
  { type: "master_bedroom", label: "Master Bedroom", wFt: 15, lFt: 14 },
  { type: "bedroom", label: "Bedroom", wFt: 12, lFt: 12 },
  { type: "kitchen", label: "Kitchen", wFt: 12, lFt: 10 },
  { type: "dining", label: "Dining Room", wFt: 12, lFt: 10 },
  { type: "bathroom", label: "Bathroom", wFt: 8, lFt: 7 },
  { type: "toilet", label: "Toilet / WC", wFt: 5, lFt: 5 },
  { type: "balcony", label: "Balcony", wFt: 12, lFt: 6 },
  { type: "hallway", label: "Hallway", wFt: 12, lFt: 6 },
  { type: "utility", label: "Utility Room", wFt: 8, lFt: 6 },
  { type: "storage", label: "Storage", wFt: 7, lFt: 6 },
];

export function LeftSidebar() {
  const [section, setSection] = useState<
    "tools" | "rooms" | "furniture" | "layers"
  >("tools");
  const [furnCategory, setFurnCategory] =
    useState<FurnitureCategory>("living");
  const [assetStatus, setAssetStatus] = useState<string | null>(null);

  const plan = useHouseStore((s) => s.plan);
  const addRectRoom = useHouseStore((s) => s.addRectRoom);
  const addFurniture = useHouseStore((s) => s.addFurniture);

  const activeTool = useEditorStore((s) => s.activeTool);
  const setActiveTool = useEditorStore((s) => s.setActiveTool);
  const activeFloorId = useEditorStore((s) => s.activeFloorId);
  const selected = useEditorStore((s) => s.selected);
  const setSelected = useEditorStore((s) => s.setSelected);
  const pendingFurniture = useEditorStore((s) => s.pendingFurniture);
  const setPendingFurniture = useEditorStore((s) => s.setPendingFurniture);
  const snapToGrid = useEditorStore((s) => s.snapToGrid);
  const snapToAngle = useEditorStore((s) => s.snapToAngle);
  const snapToEndpoint = useEditorStore((s) => s.snapToEndpoint);
  const gridSize = useEditorStore((s) => s.gridSize);
  const setSnapSettings = useEditorStore((s) => s.setSnapSettings);

  const showGrid = useEditorStore((s) => s.showGrid);
  const showMeasurements = useEditorStore((s) => s.showMeasurements);
  const showLabels = useEditorStore((s) => s.showLabels);
  const showWalls = useEditorStore((s) => s.showWalls);
  const showCeilings = useEditorStore((s) => s.showCeilings);
  const showFurniture = useEditorStore((s) => s.showFurniture);
  const showLighting = useEditorStore((s) => s.showLighting);
  const showExterior = useEditorStore((s) => s.showExterior);
  const showReferenceFloors = useEditorStore((s) => s.showReferenceFloors);
  const setShowReferenceFloors = useEditorStore(
    (s) => s.setShowReferenceFloors
  );
  const toggleLayer = useEditorStore((s) => s.toggleLayer);

  const issues = useMemo(
    () => (plan ? validateHousePlan(plan) : []),
    [plan]
  );

  if (!plan) return null;
  const u = plan.metadata.measurementUnit;
  const activeFloor =
    plan.floors.find((f) => f.id === activeFloorId) ?? plan.floors[0];

  const tools: { id: EditorTool; label: string; icon: React.ReactNode }[] = [
    { id: "select", label: "Select / Move", icon: <MousePointer2 className="h-4 w-4" /> },
    { id: "pan", label: "Pan Canvas", icon: <Hand className="h-4 w-4" /> },
    { id: "rect-room", label: "Draw Room", icon: <Square className="h-4 w-4" /> },
    { id: "poly-room", label: "Polygon Room", icon: <Pentagon className="h-4 w-4" /> },
    { id: "wall", label: "Draw Wall", icon: <Sliders className="h-4 w-4" /> },
    { id: "door", label: "Place Door", icon: <DoorOpen className="h-4 w-4" /> },
    { id: "window", label: "Place Window", icon: <LayoutGrid className="h-4 w-4" /> },
    { id: "staircase", label: "Staircase", icon: <TrendingUp className="h-4 w-4" /> },
    { id: "column", label: "Column", icon: <Box className="h-4 w-4" /> },
    { id: "measure", label: "Measure", icon: <Ruler className="h-4 w-4" /> },
  ];

  const handleQuickAddRoom = (preset: (typeof ROOM_PRESETS)[number]) => {
    if (!activeFloor) return;
    const w = u === "ft" ? preset.wFt : Number((preset.wFt * 0.3048).toFixed(1));
    const l = u === "ft" ? preset.lFt : Number((preset.lFt * 0.3048).toFixed(1));
    const offset = (activeFloor.rooms.length % 4) * (u === "ft" ? 3 : 1);
    const id = addRectRoom(activeFloor.id, {
      name: preset.label,
      type: preset.type,
      x: (u === "ft" ? 4 : 1.5) + offset,
      y: (u === "ft" ? 4 : 1.5) + offset,
      width: w,
      length: l,
      createWalls: true,
    });
    if (id) {
      setSelected({ type: "room", id });
      setActiveTool("select");
    }
  };

  const handleDropIntoSelectedRoom = (catalogId: string) => {
    if (!activeFloor) return;
    const cat = FURNITURE_CATALOG.find((c) => c.id === catalogId);
    if (!cat) return;
    const dims = catalogDimensionsInUnit(cat, u);

    // If a room is selected, drop directly inside its center!
    let targetRoom =
      selected?.type === "room"
        ? activeFloor.rooms.find((r) => r.id === selected.id)
        : activeFloor.rooms[0];
    let x = plan.metadata.plotWidth / 2;
    let y = plan.metadata.plotLength / 2;
    if (targetRoom) {
      const b = calculatePolygonBounds(targetRoom.polygon2D);
      x = b.centerX;
      y = b.centerY;
    }

    const id = addFurniture({
      floorId: activeFloor.id,
      roomId: targetRoom?.id,
      catalogId: cat.id,
      name: cat.name,
      category: cat.category,
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      z: 0,
      rotation: 0,
      width: dims.width,
      depth: dims.depth,
      height: dims.height,
      color: cat.defaultColor,
      materialId: cat.defaultMaterialId,
    });
    if (id) setSelected({ type: "furniture", id });
  };

  const handleAssetUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext !== "glb" && ext !== "gltf") {
      setAssetStatus("Only .glb / .gltf models are accepted.");
      return;
    }
    if (file.size > 25_000_000) {
      setAssetStatus("File exceeds 25 MB asset limit.");
      return;
    }
    try {
      const res = await fetch("/api/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: plan.id,
          name: file.name.replace(/\.(glb|gltf)$/i, ""),
          category: "custom",
          format: ext,
          fileSizeBytes: file.size,
          dimensions: { width: 1.5, depth: 1.0, height: 1.0 },
          metadata: { originalFile: file.name },
        }),
      });
      if (!res.ok) {
        setAssetStatus("Asset validation failed.");
        return;
      }
      setAssetStatus(`Validated & registered "${file.name}" (fallback proxy active).`);
      handleDropIntoSelectedRoom("sideboard");
    } catch {
      setAssetStatus("Could not register asset.");
    }
  };

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-slate-800 bg-[#0B1120] text-slate-200">
      {/* Sub-navigation Tabs */}
      <div className="grid grid-cols-4 border-b border-slate-800 bg-slate-950/60 p-1 text-[11px]">
        <button
          type="button"
          onClick={() => setSection("tools")}
          className={`flex flex-col items-center gap-0.5 rounded py-1.5 ${
            section === "tools"
              ? "bg-cyan-500/15 text-cyan-300"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <Wrench className="h-3.5 w-3.5" />
          Tools
        </button>
        <button
          type="button"
          onClick={() => setSection("rooms")}
          className={`flex flex-col items-center gap-0.5 rounded py-1.5 ${
            section === "rooms"
              ? "bg-cyan-500/15 text-cyan-300"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <Grid3X3 className="h-3.5 w-3.5" />
          Rooms
        </button>
        <button
          type="button"
          onClick={() => setSection("furniture")}
          className={`flex flex-col items-center gap-0.5 rounded py-1.5 ${
            section === "furniture"
              ? "bg-cyan-500/15 text-cyan-300"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <Armchair className="h-3.5 w-3.5" />
          Objects
        </button>
        <button
          type="button"
          onClick={() => setSection("layers")}
          className={`relative flex flex-col items-center gap-0.5 rounded py-1.5 ${
            section === "layers"
              ? "bg-cyan-500/15 text-cyan-300"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Layers
          {issues.length > 0 && (
            <span className="absolute right-1.5 top-1 h-2 w-2 rounded-full bg-amber-400" />
          )}
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {section === "tools" && (
          <>
            <div>
              <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                2D Architectural Tools
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {tools.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setPendingFurniture(null);
                      setActiveTool(t.id);
                    }}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                      activeTool === t.id && !pendingFurniture
                        ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-200"
                        : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700 hover:bg-slate-800/80"
                    }`}
                  >
                    {t.icon}
                    <span className="truncate">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-800 pt-3">
              <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Precision Snapping
              </h3>
              <div className="space-y-2 text-xs">
                <label className="flex items-center justify-between">
                  <span>Grid Snap</span>
                  <input
                    type="checkbox"
                    checked={snapToGrid}
                    onChange={(e) =>
                      setSnapSettings({ snapToGrid: e.target.checked })
                    }
                    className="accent-cyan-400"
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span>Angle Snap (15°)</span>
                  <input
                    type="checkbox"
                    checked={snapToAngle}
                    onChange={(e) =>
                      setSnapSettings({ snapToAngle: e.target.checked })
                    }
                    className="accent-cyan-400"
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span>Endpoint Snap</span>
                  <input
                    type="checkbox"
                    checked={snapToEndpoint}
                    onChange={(e) =>
                      setSnapSettings({ snapToEndpoint: e.target.checked })
                    }
                    className="accent-cyan-400"
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span>Grid Step ({u})</span>
                  <select
                    value={gridSize}
                    onChange={(e) =>
                      setSnapSettings({ gridSize: Number(e.target.value) })
                    }
                    className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs"
                  >
                    <option value={0.25}>0.25</option>
                    <option value={0.5}>0.5</option>
                    <option value={1}>1.0</option>
                    <option value={2}>2.0</option>
                  </select>
                </label>
              </div>
            </div>
          </>
        )}

        {section === "rooms" && (
          <div className="space-y-3">
            <div>
              <h3 className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Click to Add & Move Room
              </h3>
              <p className="mb-2 text-[11px] text-slate-400">
                Added rooms appear on <strong className="text-cyan-300">{activeFloor?.name}</strong>. Drag any room in 2D to reposition it.
              </p>
              <div className="space-y-1.5">
                {ROOM_PRESETS.map((p) => (
                  <button
                    key={p.type}
                    type="button"
                    onClick={() => handleQuickAddRoom(p)}
                    className="flex w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs hover:border-cyan-500/40 hover:bg-slate-800"
                  >
                    <span className="font-medium text-slate-200">{p.label}</span>
                    <span className="flex items-center gap-1 font-mono text-[10px] text-cyan-300">
                      {u === "ft"
                        ? `${p.wFt}×${p.lFt}'`
                        : `${(p.wFt * 0.3048).toFixed(1)}×${(
                            p.lFt * 0.3048
                          ).toFixed(1)}m`}
                      <Plus className="h-3.5 w-3.5" />
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {activeFloor && activeFloor.rooms.length > 0 && (
              <div className="border-t border-slate-800 pt-3">
                <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Rooms on {activeFloor.name}
                </h3>
                <div className="space-y-1">
                  {activeFloor.rooms.map((rm) => (
                    <button
                      key={rm.id}
                      type="button"
                      onClick={() => setSelected({ type: "room", id: rm.id })}
                      className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-xs ${
                        selected?.type === "room" && selected.id === rm.id
                          ? "bg-cyan-500/20 text-cyan-200 border border-cyan-500/40"
                          : "bg-slate-900/50 text-slate-300 hover:bg-slate-800"
                      }`}
                    >
                      <span className="truncate">{rm.name}</span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {Math.round(rm.area)} {u === "ft" ? "sf" : "m²"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {section === "furniture" && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1">
              {(
                [
                  "living",
                  "bedroom",
                  "kitchen",
                  "bathroom",
                  "dining",
                  "decor",
                ] as FurnitureCategory[]
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFurnCategory(cat)}
                  className={`rounded-md px-2 py-1 text-[11px] capitalize ${
                    furnCategory === cat
                      ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                      : "bg-slate-900 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              {FURNITURE_CATALOG.filter((c) => c.category === furnCategory).map(
                (item) => {
                  const d = catalogDimensionsInUnit(item, u);
                  const isPending = pendingFurniture?.catalogId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-lg border p-2 text-xs ${
                        isPending
                          ? "border-cyan-400 bg-cyan-500/10"
                          : "border-slate-800 bg-slate-900/70"
                      }`}
                    >
                      <div className="flex items-center justify-between font-medium text-slate-200">
                        <span>{item.name}</span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {d.width}×{d.depth} {u}
                        </span>
                      </div>
                      <div className="mt-1.5 flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setPendingFurniture(
                              isPending ? null : { catalogId: item.id }
                            )
                          }
                          className="flex-1 rounded bg-slate-800 py-1 text-[11px] text-cyan-300 hover:bg-slate-700"
                        >
                          {isPending ? "Cancel" : "Place on 2D"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDropIntoSelectedRoom(item.id)}
                          className="rounded bg-cyan-600/80 px-2.5 py-1 text-[11px] text-white hover:bg-cyan-500"
                        >
                          Quick Add
                        </button>
                      </div>
                    </div>
                  );
                }
              )}
            </div>

            {/* Custom Asset Upload Validator */}
            <div className="border-t border-slate-800 pt-3">
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-700 bg-slate-900/50 px-3 py-2 text-xs text-slate-300 hover:border-cyan-400/50">
                <Upload className="h-3.5 w-3.5 text-cyan-400" />
                <span>Validate & Import GLB/GLTF</span>
                <input
                  type="file"
                  accept=".glb,.gltf"
                  onChange={handleAssetUpload}
                  className="hidden"
                />
              </label>
              {assetStatus && (
                <p className="mt-1.5 text-[11px] text-cyan-300">{assetStatus}</p>
              )}
            </div>
          </div>
        )}

        {section === "layers" && (
          <div className="space-y-4">
            <div>
              <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Scene Visibility Layers
              </h3>
              <div className="space-y-1.5 text-xs">
                {[
                  { key: "showGrid" as const, label: "Architectural Grid", val: showGrid },
                  { key: "showWalls" as const, label: "Walls & Openings", val: showWalls },
                  { key: "showFurniture" as const, label: "Furniture & Fixtures", val: showFurniture },
                  { key: "showLabels" as const, label: "Room Labels", val: showLabels },
                  { key: "showMeasurements" as const, label: "Dimensions", val: showMeasurements },
                  { key: "showCeilings" as const, label: "Ceilings & Roof", val: showCeilings },
                  { key: "showLighting" as const, label: "Interior Lighting", val: showLighting },
                  { key: "showExterior" as const, label: "Exterior & Site", val: showExterior },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between rounded bg-slate-900/50 px-2.5 py-1.5"
                  >
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={item.val}
                      onChange={() => toggleLayer(item.key)}
                      className="accent-cyan-400"
                    />
                  </label>
                ))}
                <label className="flex items-center justify-between rounded bg-slate-900/50 px-2.5 py-1.5">
                  <span>Reference Ghost Floors</span>
                  <input
                    type="checkbox"
                    checked={showReferenceFloors}
                    onChange={(e) => setShowReferenceFloors(e.target.checked)}
                    className="accent-cyan-400"
                  />
                </label>
              </div>
            </div>

            <div className="border-t border-slate-800 pt-3">
              <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Design Validation ({issues.length})
              </h3>
              {issues.length === 0 ? (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-300">
                  All architectural geometry checks passed.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {issues.map((iss) => (
                    <div
                      key={iss.id}
                      className={`flex items-start gap-2 rounded-lg border p-2 text-[11px] ${
                        iss.severity === "error"
                          ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
                          : iss.severity === "warning"
                          ? "border-amber-500/40 bg-amber-500/10 text-amber-200"
                          : "border-slate-700 bg-slate-900 text-slate-300"
                      }`}
                    >
                      {iss.severity === "info" ? (
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>{iss.message}</span>
                    </div>
                  ))}
                </div>
              )}
              <p className="mt-2 text-[10px] text-slate-500">
                Guidance only — does not substitute for certified structural engineering or code sign-off.
              </p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
