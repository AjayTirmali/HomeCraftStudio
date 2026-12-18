"use client";

import React from "react";
import { useHouseStore } from "@/store/houseStore";
import { useEditorStore } from "@/store/editorStore";
import { MATERIAL_LIBRARY } from "@/features/materials/materialLibrary";
import { computeHouseMetrics } from "@/features/measurements/validationEngine";
import { calculatePolygonBounds, distance2D } from "@/lib/geometry/polygon";
import { formatArea, formatLength } from "@/lib/geometry/units";
import type {
  CeilingFixtureType,
  DoorType,
  RailingType,
  RoofType,
  RoomType,
  StaircaseType,
  WindowType,
} from "@/types/architecture";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Copy,
  Crosshair,
  Eye,
  Lock,
  RotateCw,
  Trash2,
  Unlock,
} from "lucide-react";

export function PropertiesPanel() {
  const plan = useHouseStore((s) => s.plan);
  const updateRoom = useHouseStore((s) => s.updateRoom);
  const moveRoom = useHouseStore((s) => s.moveRoom);
  const resizeRoom = useHouseStore((s) => s.resizeRoom);
  const rotateRoom = useHouseStore((s) => s.rotateRoom);
  const deleteRoom = useHouseStore((s) => s.deleteRoom);
  const updateWall = useHouseStore((s) => s.updateWall);
  const deleteWall = useHouseStore((s) => s.deleteWall);
  const updateDoor = useHouseStore((s) => s.updateDoor);
  const deleteDoor = useHouseStore((s) => s.deleteDoor);
  const updateWindow = useHouseStore((s) => s.updateWindow);
  const deleteWindow = useHouseStore((s) => s.deleteWindow);
  const updateStaircase = useHouseStore((s) => s.updateStaircase);
  const deleteStaircase = useHouseStore((s) => s.deleteStaircase);
  const updateColumn = useHouseStore((s) => s.updateColumn);
  const deleteColumn = useHouseStore((s) => s.deleteColumn);
  const updateFurniture = useHouseStore((s) => s.updateFurniture);
  const duplicateFurniture = useHouseStore((s) => s.duplicateFurniture);
  const deleteFurniture = useHouseStore((s) => s.deleteFurniture);
  const updateExterior = useHouseStore((s) => s.updateExterior);
  const updateProjectMeta = useHouseStore((s) => s.updateProjectMeta);

  const selected = useEditorStore((s) => s.selected);
  const setSelected = useEditorStore((s) => s.setSelected);
  const activeTab = useEditorStore((s) => s.activeTab);
  const isolatedRoomId = useEditorStore((s) => s.isolatedRoomId);
  const setIsolatedRoomId = useEditorStore((s) => s.setIsolatedRoomId);
  const triggerFocusRoom = useEditorStore((s) => s.triggerFocusRoom);
  const transformMode = useEditorStore((s) => s.transformMode);
  const setTransformMode = useEditorStore((s) => s.setTransformMode);

  if (!plan) return null;
  const u = plan.metadata.measurementUnit;
  const metrics = computeHouseMetrics(plan);

  const wallMats = MATERIAL_LIBRARY.filter((m) => m.category === "wall");
  const floorMats = MATERIAL_LIBRARY.filter((m) => m.category === "floor");
  const ceilMats = MATERIAL_LIBRARY.filter((m) => m.category === "ceiling");
  const extMats = MATERIAL_LIBRARY.filter((m) => m.category === "exterior");
  const roofMats = MATERIAL_LIBRARY.filter((m) => m.category === "roof");
  const furnMats = MATERIAL_LIBRARY.filter((m) => m.category === "furniture");

  // Exterior Studio mode inspector
  if (activeTab === "exterior" && !selected) {
    const ext = plan.exterior;
    return (
      <aside className="flex h-full w-72 shrink-0 flex-col border-l border-slate-800 bg-[#0B1120] p-3 text-xs text-slate-200 overflow-y-auto space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
          Exterior & Elevation Studio
        </h2>

        <div className="space-y-2.5">
          <label className="block">
            <span className="text-[11px] text-slate-400">Facade Cladding Material</span>
            <select
              value={ext.facadeMaterialId}
              onChange={(e) => {
                const mat = extMats.find((m) => m.id === e.target.value);
                updateExterior({
                  facadeMaterialId: e.target.value,
                  facadeColor: mat?.color ?? ext.facadeColor,
                });
              }}
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5"
            >
              {extMats.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center justify-between">
            <span className="text-slate-400">Facade Tint</span>
            <input
              type="color"
              value={ext.facadeColor}
              onChange={(e) => updateExterior({ facadeColor: e.target.value })}
              className="h-7 w-12 rounded border border-slate-700 bg-transparent"
            />
          </label>

          <label className="block">
            <span className="text-[11px] text-slate-400">Roof Geometry</span>
            <select
              value={ext.roofType}
              onChange={(e) =>
                updateExterior({ roofType: e.target.value as RoofType })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5"
            >
              <option value="flat">Flat Roof + Parapet</option>
              <option value="sloped">Sloped Pitched Roof</option>
              <option value="terrace">Open Terrace</option>
            </select>
          </label>

          <label className="block">
            <span className="text-[11px] text-slate-400">Roof Material</span>
            <select
              value={ext.roofMaterialId}
              onChange={(e) => {
                const mat = roofMats.find((m) => m.id === e.target.value);
                updateExterior({
                  roofMaterialId: e.target.value,
                  roofColor: mat?.color ?? ext.roofColor,
                });
              }}
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5"
            >
              {roofMats.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[11px] text-slate-400">
              Parapet Height ({u})
            </span>
            <input
              type="number"
              step={0.5}
              min={0}
              max={6}
              value={ext.parapetHeight}
              onChange={(e) =>
                updateExterior({ parapetHeight: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono"
            />
          </label>
        </div>

        <div className="border-t border-slate-800 pt-3 space-y-2">
          <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Site, Compound & Landscaping
          </h3>
          {[
            { key: "compoundWallEnabled" as const, label: "Compound Wall" },
            { key: "drivewayEnabled" as const, label: "Driveway" },
            { key: "parkingEnabled" as const, label: "Parking Bay" },
            { key: "gardenEnabled" as const, label: "Garden & Trees" },
            { key: "exteriorLightsEnabled" as const, label: "Exterior Wall Sconces" },
            { key: "rainwaterDrainageEnabled" as const, label: "Rainwater Downspouts" },
          ].map((t) => (
            <label
              key={t.key}
              className="flex items-center justify-between rounded bg-slate-900/60 px-2.5 py-1.5"
            >
              <span>{t.label}</span>
              <input
                type="checkbox"
                checked={ext[t.key]}
                onChange={(e) => updateExterior({ [t.key]: e.target.checked })}
                className="accent-cyan-400"
              />
            </label>
          ))}

          <label className="block pt-1">
            <span className="text-[11px] text-slate-400">Main Gate Style</span>
            <select
              value={ext.mainGateStyle}
              onChange={(e) =>
                updateExterior({
                  mainGateStyle: e.target.value as typeof ext.mainGateStyle,
                })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5"
            >
              <option value="modern-slat">Modern Architectural Slat</option>
              <option value="wrought-iron">Wrought Iron</option>
              <option value="solid-wood">Solid Timber</option>
            </select>
          </label>

          <label className="block">
            <span className="text-[11px] text-slate-400">
              Main Gate Width ({u})
            </span>
            <input
              type="number"
              step={1}
              min={4}
              max={30}
              value={ext.mainGateWidth}
              onChange={(e) =>
                updateExterior({ mainGateWidth: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono"
            />
          </label>
        </div>
      </aside>
    );
  }

  // ROOM INSPECTOR
  if (selected?.type === "room") {
    const room = plan.floors
      .flatMap((f) => f.rooms)
      .find((r) => r.id === selected.id);
    if (!room) return null;
    const bounds = calculatePolygonBounds(room.polygon2D);

    return (
      <aside className="flex h-full w-72 shrink-0 flex-col border-l border-slate-800 bg-[#0B1120] p-3 text-xs text-slate-200 overflow-y-auto space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
            Room Properties
          </h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                updateRoom(room.id, { locked: !room.locked })
              }
              className="rounded p-1 hover:bg-slate-800"
              title={room.locked ? "Unlock Room" : "Lock Room"}
            >
              {room.locked ? (
                <Lock className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Unlock className="h-3.5 w-3.5 text-slate-400" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                deleteRoom(room.id);
                setSelected(null);
              }}
              className="rounded p-1 text-rose-400 hover:bg-rose-500/20"
              title="Delete Room"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          <label className="block">
            <span className="text-[11px] text-slate-400">Room Name</span>
            <input
              type="text"
              value={room.name}
              onChange={(e) => updateRoom(room.id, { name: e.target.value })}
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5"
            />
          </label>

          <label className="block">
            <span className="text-[11px] text-slate-400">Category</span>
            <select
              value={room.type}
              onChange={(e) =>
                updateRoom(room.id, { type: e.target.value as RoomType })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5"
            >
              <option value="living">Living Room</option>
              <option value="master_bedroom">Master Bedroom</option>
              <option value="bedroom">Bedroom</option>
              <option value="kitchen">Kitchen</option>
              <option value="dining">Dining Room</option>
              <option value="bathroom">Bathroom</option>
              <option value="toilet">Toilet</option>
              <option value="balcony">Balcony</option>
              <option value="hallway">Hallway</option>
              <option value="utility">Utility Room</option>
              <option value="staircase">Staircase Area</option>
              <option value="storage">Storage</option>
              <option value="custom">Custom</option>
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[11px] text-slate-400">Width ({u})</span>
              <input
                type="number"
                step={0.5}
                min={1}
                value={Number(bounds.width.toFixed(2))}
                onChange={(e) =>
                  resizeRoom(room.id, Number(e.target.value), bounds.length)
                }
                className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-slate-400">Length ({u})</span>
              <input
                type="number"
                step={0.5}
                min={1}
                value={Number(bounds.length.toFixed(2))}
                onChange={(e) =>
                  resizeRoom(room.id, bounds.width, Number(e.target.value))
                }
                className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[11px] text-slate-400">
                Wall Height ({u})
              </span>
              <input
                type="number"
                step={0.5}
                min={2}
                value={room.wallHeight}
                onChange={(e) =>
                  updateRoom(room.id, { wallHeight: Number(e.target.value) })
                }
                className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono"
              />
            </label>
            <div className="rounded border border-slate-800 bg-slate-900/70 px-2 py-1.5">
              <span className="block text-[10px] text-slate-400">Area</span>
              <span className="font-mono text-cyan-300">
                {formatArea(room.area, u)}
              </span>
            </div>
          </div>

          {/* Direct Move & Rotate Room Controls */}
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <span>Move & Rotate Room</span>
              <span className="font-mono text-slate-500">
                X:{bounds.minX.toFixed(1)} Y:{bounds.minY.toFixed(1)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="grid grid-cols-3 gap-1">
                <div />
                <button
                  type="button"
                  onClick={() => moveRoom(room.id, 0, -1, true)}
                  className="rounded bg-slate-800 p-1.5 hover:bg-slate-700"
                  title="Move North (-Y)"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <div />
                <button
                  type="button"
                  onClick={() => moveRoom(room.id, -1, 0, true)}
                  className="rounded bg-slate-800 p-1.5 hover:bg-slate-700"
                  title="Move West (-X)"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveRoom(room.id, 0, 1, true)}
                  className="rounded bg-slate-800 p-1.5 hover:bg-slate-700"
                  title="Move South (+Y)"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveRoom(room.id, 1, 0, true)}
                  className="rounded bg-slate-800 p-1.5 hover:bg-slate-700"
                  title="Move East (+X)"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => rotateRoom(room.id, 90)}
                className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 text-[11px] hover:bg-slate-700"
              >
                <RotateCw className="h-3.5 w-3.5 text-cyan-400" />
                90°
              </button>
            </div>
          </div>

          {/* 3D Focus & Isolate */}
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={triggerFocusRoom}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/15 py-1.5 text-[11px] text-cyan-200 hover:bg-cyan-500/25"
            >
              <Crosshair className="h-3.5 w-3.5" />
              Focus 3D
            </button>
            <button
              type="button"
              onClick={() =>
                setIsolatedRoomId(
                  isolatedRoomId === room.id ? null : room.id
                )
              }
              className={`flex flex-1 items-center justify-center gap-1 rounded-lg border py-1.5 text-[11px] ${
                isolatedRoomId === room.id
                  ? "border-amber-400/60 bg-amber-500/20 text-amber-200"
                  : "border-slate-700 bg-slate-800 text-slate-300"
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              {isolatedRoomId === room.id ? "Show All" : "Isolate"}
            </button>
          </div>
        </div>

        {/* Interior Customization */}
        <div className="border-t border-slate-800 pt-3 space-y-2.5">
          <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Interior Finishes & Lighting
          </h3>

          <label className="block">
            <span className="text-[11px] text-slate-400">Floor Material</span>
            <select
              value={room.floorMaterialId}
              onChange={(e) =>
                updateRoom(room.id, { floorMaterialId: e.target.value })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5"
            >
              {floorMats.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[11px] text-slate-400">Ceiling Material</span>
            <select
              value={room.ceilingMaterialId}
              onChange={(e) =>
                updateRoom(room.id, { ceilingMaterialId: e.target.value })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5"
            >
              {ceilMats.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center justify-between">
            <span className="text-slate-400">Wall Paint Color</span>
            <input
              type="color"
              value={room.wallColor}
              onChange={(e) =>
                updateRoom(room.id, { wallColor: e.target.value })
              }
              className="h-7 w-12 rounded border border-slate-700 bg-transparent"
            />
          </label>

          <label className="block">
            <span className="text-[11px] text-slate-400">Ceiling Fixture</span>
            <select
              value={room.ceilingFixture}
              onChange={(e) =>
                updateRoom(room.id, {
                  ceilingFixture: e.target.value as CeilingFixtureType,
                })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5"
            >
              <option value="recessed">Recessed LED Downlights</option>
              <option value="chandelier">Architectural Chandelier</option>
              <option value="fan">Ceiling Fan</option>
              <option value="pendant">Pendant Fixture</option>
              <option value="none">None</option>
            </select>
          </label>

          <label className="flex items-center justify-between">
            <span>False Ceiling Cove</span>
            <input
              type="checkbox"
              checked={room.falseCeiling}
              onChange={(e) =>
                updateRoom(room.id, { falseCeiling: e.target.checked })
              }
              className="accent-cyan-400"
            />
          </label>

          <label className="block">
            <span className="flex justify-between text-[11px] text-slate-400">
              <span>Lighting Intensity</span>
              <span className="font-mono text-cyan-300">
                {room.lightingIntensity.toFixed(1)}
              </span>
            </span>
            <input
              type="range"
              min={0}
              max={3}
              step={0.1}
              value={room.lightingIntensity}
              onChange={(e) =>
                updateRoom(room.id, {
                  lightingIntensity: Number(e.target.value),
                })
              }
              className="mt-1 w-full accent-cyan-400"
            />
          </label>
        </div>
      </aside>
    );
  }

  // WALL INSPECTOR
  if (selected?.type === "wall") {
    const wall = plan.walls.find((w) => w.id === selected.id);
    if (!wall) return null;
    const len = distance2D(wall.start, wall.end);

    const setWallLength = (nextLen: number) => {
      if (nextLen <= 0.2 || len < 0.01) return;
      const dx = (wall.end.x - wall.start.x) / len;
      const dy = (wall.end.y - wall.start.y) / len;
      updateWall(wall.id, {
        end: {
          x: Number((wall.start.x + dx * nextLen).toFixed(2)),
          y: Number((wall.start.y + dy * nextLen).toFixed(2)),
        },
      });
    };

    return (
      <aside className="flex h-full w-72 shrink-0 flex-col border-l border-slate-800 bg-[#0B1120] p-3 text-xs text-slate-200 overflow-y-auto space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
            Wall Properties
          </h2>
          <button
            type="button"
            onClick={() => {
              deleteWall(wall.id);
              setSelected(null);
            }}
            className="rounded p-1 text-rose-400 hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <label className="block">
          <span className="text-[11px] text-slate-400">Length ({u})</span>
          <input
            type="number"
            step={0.5}
            min={0.5}
            value={Number(len.toFixed(2))}
            onChange={(e) => setWallLength(Number(e.target.value))}
            className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-[11px] text-slate-400">Thickness ({u})</span>
            <input
              type="number"
              step={0.05}
              min={0.1}
              value={wall.thickness}
              onChange={(e) =>
                updateWall(wall.id, { thickness: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] text-slate-400">Height ({u})</span>
            <input
              type="number"
              step={0.5}
              min={1}
              value={wall.height}
              onChange={(e) =>
                updateWall(wall.id, { height: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono"
            />
          </label>
        </div>

        <label className="block">
          <span className="text-[11px] text-slate-400">Wall Material</span>
          <select
            value={wall.materialId}
            onChange={(e) =>
              updateWall(wall.id, { materialId: e.target.value })
            }
            className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5"
          >
            {[...wallMats, ...extMats].map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center justify-between">
          <span className="text-slate-400">Color</span>
          <input
            type="color"
            value={wall.interiorColor}
            onChange={(e) =>
              updateWall(wall.id, { interiorColor: e.target.value })
            }
            className="h-7 w-12 rounded border border-slate-700 bg-transparent"
          />
        </label>

        <label className="flex items-center justify-between">
          <span>Exterior Facade Wall</span>
          <input
            type="checkbox"
            checked={wall.isExterior}
            onChange={(e) =>
              updateWall(wall.id, { isExterior: e.target.checked })
            }
            className="accent-cyan-400"
          />
        </label>
      </aside>
    );
  }

  // DOOR INSPECTOR
  if (selected?.type === "door") {
    const door = plan.doors.find((d) => d.id === selected.id);
    if (!door) return null;
    return (
      <aside className="flex h-full w-72 shrink-0 flex-col border-l border-slate-800 bg-[#0B1120] p-3 text-xs text-slate-200 overflow-y-auto space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
            Door Opening
          </h2>
          <button
            type="button"
            onClick={() => {
              deleteDoor(door.id);
              setSelected(null);
            }}
            className="rounded p-1 text-rose-400 hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <label className="block">
          <span className="text-[11px] text-slate-400">Door Style</span>
          <select
            value={door.doorType}
            onChange={(e) =>
              updateDoor(door.id, { doorType: e.target.value as DoorType })
            }
            className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5"
          >
            <option value="hinged">Hinged Single</option>
            <option value="double">Double Leaf</option>
            <option value="sliding">Sliding Glass</option>
            <option value="arch">Open Archway</option>
          </select>
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-[11px] text-slate-400">Width ({u})</span>
            <input
              type="number"
              step={0.25}
              min={1}
              value={door.width}
              onChange={(e) =>
                updateDoor(door.id, { width: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] text-slate-400">Height ({u})</span>
            <input
              type="number"
              step={0.25}
              min={1.5}
              value={door.height}
              onChange={(e) =>
                updateDoor(door.id, { height: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono"
            />
          </label>
        </div>

        <label className="block">
          <span className="flex justify-between text-[11px] text-slate-400">
            <span>Wall Offset</span>
            <span className="font-mono">
              {Math.round(door.positionAlongWall * 100)}%
            </span>
          </span>
          <input
            type="range"
            min={0.08}
            max={0.92}
            step={0.01}
            value={door.positionAlongWall}
            onChange={(e) =>
              updateDoor(door.id, {
                positionAlongWall: Number(e.target.value),
              })
            }
            className="mt-1 w-full accent-cyan-400"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() =>
              updateDoor(door.id, {
                swingDirection:
                  door.swingDirection === "left" ? "right" : "left",
              })
            }
            className="rounded border border-slate-700 bg-slate-900 py-1.5"
          >
            Hinge: {door.swingDirection}
          </button>
          <button
            type="button"
            onClick={() =>
              updateDoor(door.id, { swingInward: !door.swingInward })
            }
            className="rounded border border-slate-700 bg-slate-900 py-1.5"
          >
            {door.swingInward ? "Swing In" : "Swing Out"}
          </button>
        </div>

        <label className="flex items-center justify-between">
          <span className="text-slate-400">Leaf Color</span>
          <input
            type="color"
            value={door.color}
            onChange={(e) => updateDoor(door.id, { color: e.target.value })}
            className="h-7 w-12 rounded border border-slate-700 bg-transparent"
          />
        </label>
      </aside>
    );
  }

  // WINDOW INSPECTOR
  if (selected?.type === "window") {
    const win = plan.windows.find((w) => w.id === selected.id);
    if (!win) return null;
    return (
      <aside className="flex h-full w-72 shrink-0 flex-col border-l border-slate-800 bg-[#0B1120] p-3 text-xs text-slate-200 overflow-y-auto space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
            Window Opening
          </h2>
          <button
            type="button"
            onClick={() => {
              deleteWindow(win.id);
              setSelected(null);
            }}
            className="rounded p-1 text-rose-400 hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <label className="block">
          <span className="text-[11px] text-slate-400">Window Type</span>
          <select
            value={win.windowType}
            onChange={(e) =>
              updateWindow(win.id, {
                windowType: e.target.value as WindowType,
              })
            }
            className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5"
          >
            <option value="casement">Casement</option>
            <option value="sliding">Sliding</option>
            <option value="fixed">Fixed Picture</option>
            <option value="bay">Bay Window</option>
          </select>
        </label>

        <div className="grid grid-cols-3 gap-1.5">
          <label className="block">
            <span className="text-[10px] text-slate-400">Width</span>
            <input
              type="number"
              step={0.25}
              min={0.5}
              value={win.width}
              onChange={(e) =>
                updateWindow(win.id, { width: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[10px] text-slate-400">Height</span>
            <input
              type="number"
              step={0.25}
              min={0.5}
              value={win.height}
              onChange={(e) =>
                updateWindow(win.id, { height: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[10px] text-slate-400">Sill</span>
            <input
              type="number"
              step={0.25}
              min={0}
              value={win.sillHeight}
              onChange={(e) =>
                updateWindow(win.id, { sillHeight: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 font-mono"
            />
          </label>
        </div>

        <label className="block">
          <span className="flex justify-between text-[11px] text-slate-400">
            <span>Wall Offset</span>
            <span className="font-mono">
              {Math.round(win.positionAlongWall * 100)}%
            </span>
          </span>
          <input
            type="range"
            min={0.08}
            max={0.92}
            step={0.01}
            value={win.positionAlongWall}
            onChange={(e) =>
              updateWindow(win.id, {
                positionAlongWall: Number(e.target.value),
              })
            }
            className="mt-1 w-full accent-cyan-400"
          />
        </label>

        <label className="block">
          <span className="flex justify-between text-[11px] text-slate-400">
            <span>Glass Opacity</span>
            <span className="font-mono">{win.glassOpacity.toFixed(2)}</span>
          </span>
          <input
            type="range"
            min={0.1}
            max={0.85}
            step={0.05}
            value={win.glassOpacity}
            onChange={(e) =>
              updateWindow(win.id, { glassOpacity: Number(e.target.value) })
            }
            className="mt-1 w-full accent-cyan-400"
          />
        </label>
      </aside>
    );
  }

  // STAIRCASE INSPECTOR
  if (selected?.type === "staircase") {
    const st = plan.staircases.find((s) => s.id === selected.id);
    if (!st) return null;
    return (
      <aside className="flex h-full w-72 shrink-0 flex-col border-l border-slate-800 bg-[#0B1120] p-3 text-xs text-slate-200 overflow-y-auto space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
            Staircase Designer
          </h2>
          <button
            type="button"
            onClick={() => {
              deleteStaircase(st.id);
              setSelected(null);
            }}
            className="rounded p-1 text-rose-400 hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <label className="block">
          <span className="text-[11px] text-slate-400">Configuration</span>
          <select
            value={st.type}
            onChange={(e) =>
              updateStaircase(st.id, { type: e.target.value as StaircaseType })
            }
            className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5"
          >
            <option value="straight">Straight Run</option>
            <option value="l-shaped">L-Shaped (90° Landing)</option>
            <option value="u-shaped">U-Shaped (180° Switchback)</option>
            <option value="spiral">Spiral</option>
          </select>
        </label>

        <label className="block">
          <span className="text-[11px] text-slate-400">Connects To Floor</span>
          <select
            value={st.targetFloorId ?? ""}
            onChange={(e) => {
              const target = plan.floors.find((f) => f.id === e.target.value);
              const origin = plan.floors.find((f) => f.id === st.floorId);
              const rise =
                target && origin
                  ? Math.max(2, target.elevation - origin.elevation)
                  : st.totalRise;
              updateStaircase(st.id, {
                targetFloorId: e.target.value || undefined,
                totalRise: rise,
              });
            }}
            className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5"
          >
            <option value="">None</option>
            {plan.floors
              .filter((f) => f.id !== st.floorId)
              .map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} (Elev {f.elevation} {u})
                </option>
              ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-[11px] text-slate-400">Width ({u})</span>
            <input
              type="number"
              step={0.25}
              min={2}
              value={st.width}
              onChange={(e) =>
                updateStaircase(st.id, { width: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] text-slate-400">Steps / Risers</span>
            <input
              type="number"
              step={1}
              min={4}
              max={40}
              value={st.steps}
              onChange={(e) =>
                updateStaircase(st.id, { steps: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] text-slate-400">Total Rise ({u})</span>
            <input
              type="number"
              step={0.25}
              min={2}
              value={st.totalRise}
              onChange={(e) =>
                updateStaircase(st.id, { totalRise: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] text-slate-400">Total Run ({u})</span>
            <input
              type="number"
              step={0.5}
              min={2}
              value={st.totalRun}
              onChange={(e) =>
                updateStaircase(st.id, { totalRun: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono"
            />
          </label>
        </div>

        {/* Auto-calculated Riser & Tread */}
        <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-2 font-mono text-[11px] text-cyan-200">
          <div>Riser Height: {st.riserHeight.toFixed(2)} {u}</div>
          <div>Tread Depth: {st.treadDepth.toFixed(2)} {u}</div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-[11px] text-slate-400">Rotation (°)</span>
            <input
              type="number"
              step={15}
              value={st.rotation}
              onChange={(e) =>
                updateStaircase(st.id, { rotation: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[11px] text-slate-400">Railing</span>
            <select
              value={st.railingType}
              onChange={(e) =>
                updateStaircase(st.id, {
                  railingType: e.target.value as RailingType,
                })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5"
            >
              <option value="glass">Tempered Glass</option>
              <option value="wood">Timber Rail</option>
              <option value="metal">Steel Baluster</option>
              <option value="none">None</option>
            </select>
          </label>
        </div>
      </aside>
    );
  }

  // COLUMN INSPECTOR
  if (selected?.type === "column") {
    const col = plan.columns.find((c) => c.id === selected.id);
    if (!col) return null;
    return (
      <aside className="flex h-full w-72 shrink-0 flex-col border-l border-slate-800 bg-[#0B1120] p-3 text-xs text-slate-200 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
            Structural Column
          </h2>
          <button
            type="button"
            onClick={() => {
              deleteColumn(col.id);
              setSelected(null);
            }}
            className="rounded p-1 text-rose-400 hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
        <label className="block">
          <span className="text-[11px] text-slate-400">Profile Shape</span>
          <select
            value={col.shape}
            onChange={(e) =>
              updateColumn(col.id, {
                shape: e.target.value as "rectangular" | "circular",
              })
            }
            className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5"
          >
            <option value="rectangular">Rectangular</option>
            <option value="circular">Circular</option>
          </select>
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          <label className="block">
            <span className="text-[10px] text-slate-400">Width</span>
            <input
              type="number"
              step={0.1}
              value={col.width}
              onChange={(e) =>
                updateColumn(col.id, { width: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[10px] text-slate-400">Depth</span>
            <input
              type="number"
              step={0.1}
              value={col.depth}
              onChange={(e) =>
                updateColumn(col.id, { depth: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[10px] text-slate-400">Height</span>
            <input
              type="number"
              step={0.5}
              value={col.height}
              onChange={(e) =>
                updateColumn(col.id, { height: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 font-mono"
            />
          </label>
        </div>
      </aside>
    );
  }

  // FURNITURE INSPECTOR
  if (selected?.type === "furniture") {
    const item = plan.furnitureItems.find((f) => f.id === selected.id);
    if (!item) return null;
    return (
      <aside className="flex h-full w-72 shrink-0 flex-col border-l border-slate-800 bg-[#0B1120] p-3 text-xs text-slate-200 overflow-y-auto space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
            Furniture Inspector
          </h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => updateFurniture(item.id, { locked: !item.locked })}
              className="rounded p-1 hover:bg-slate-800"
              title="Lock / Unlock"
            >
              {item.locked ? (
                <Lock className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Unlock className="h-3.5 w-3.5 text-slate-400" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                const nid = duplicateFurniture(item.id);
                if (nid) setSelected({ type: "furniture", id: nid });
              }}
              className="rounded p-1 hover:bg-slate-800"
              title="Duplicate"
            >
              <Copy className="h-3.5 w-3.5 text-slate-300" />
            </button>
            <button
              type="button"
              onClick={() => {
                deleteFurniture(item.id);
                setSelected(null);
              }}
              className="rounded p-1 text-rose-400 hover:bg-rose-500/20"
              title="Delete"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <label className="block">
          <span className="text-[11px] text-slate-400">Item Name</span>
          <input
            type="text"
            value={item.name}
            onChange={(e) => updateFurniture(item.id, { name: e.target.value })}
            className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5"
          />
        </label>

        {/* 3D Transform Gizmo Mode */}
        <div>
          <span className="text-[10px] uppercase tracking-wider text-slate-400">
            3D Gizmo Mode
          </span>
          <div className="mt-1 grid grid-cols-3 gap-1">
            {(["translate", "rotate", "scale"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setTransformMode(m)}
                className={`rounded border py-1 text-[11px] capitalize ${
                  transformMode === m
                    ? "border-cyan-400 bg-cyan-500/20 text-cyan-200"
                    : "border-slate-700 bg-slate-900 text-slate-400"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <label className="block">
            <span className="text-[10px] text-slate-400">Width ({u})</span>
            <input
              type="number"
              step={0.25}
              min={0.3}
              value={item.width}
              onChange={(e) =>
                updateFurniture(item.id, { width: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[10px] text-slate-400">Depth ({u})</span>
            <input
              type="number"
              step={0.25}
              min={0.3}
              value={item.depth}
              onChange={(e) =>
                updateFurniture(item.id, { depth: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[10px] text-slate-400">Height ({u})</span>
            <input
              type="number"
              step={0.25}
              min={0.3}
              value={item.height}
              onChange={(e) =>
                updateFurniture(item.id, { height: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 font-mono"
            />
          </label>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <label className="block">
            <span className="text-[10px] text-slate-400">Pos X ({u})</span>
            <input
              type="number"
              step={0.5}
              value={item.x}
              onChange={(e) =>
                updateFurniture(item.id, { x: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[10px] text-slate-400">Pos Y ({u})</span>
            <input
              type="number"
              step={0.5}
              value={item.y}
              onChange={(e) =>
                updateFurniture(item.id, { y: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[10px] text-slate-400">Rot (°)</span>
            <input
              type="number"
              step={15}
              value={item.rotation}
              onChange={(e) =>
                updateFurniture(item.id, { rotation: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 font-mono"
            />
          </label>
        </div>

        <label className="block">
          <span className="text-[11px] text-slate-400">Material Finish</span>
          <select
            value={item.materialId}
            onChange={(e) => {
              const mat = furnMats.find((m) => m.id === e.target.value);
              updateFurniture(item.id, {
                materialId: e.target.value,
                color: mat?.color ?? item.color,
              });
            }}
            className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5"
          >
            {furnMats.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center justify-between">
          <span className="text-slate-400">Custom Color</span>
          <input
            type="color"
            value={item.color}
            onChange={(e) =>
              updateFurniture(item.id, { color: e.target.value })
            }
            className="h-7 w-12 rounded border border-slate-700 bg-transparent"
          />
        </label>
      </aside>
    );
  }

  // DEFAULT OVERVIEW INSPECTOR
  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-l border-slate-800 bg-[#0B1120] p-3 text-xs text-slate-200 overflow-y-auto space-y-4">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
        Project Overview
      </h2>
      <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/60 p-3 font-mono text-[11px]">
        <div className="flex justify-between">
          <span className="text-slate-400">Plot Area:</span>
          <span>{formatArea(metrics.plotArea, u)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Built-up Area:</span>
          <span className="text-cyan-300">
            {formatArea(metrics.builtUpArea, u)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Total Wall Len:</span>
          <span>{formatLength(metrics.totalWallLength, u)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Building Height:</span>
          <span>{formatLength(metrics.totalBuildingHeight, u)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Openings:</span>
          <span>
            {metrics.doorCount} Doors / {metrics.windowCount} Win
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Furniture:</span>
          <span>{metrics.furnitureCount} Items</span>
        </div>
      </div>

      <div className="space-y-2 border-t border-slate-800 pt-3">
        <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Plot & Global Settings
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-[10px] text-slate-400">Plot Width ({u})</span>
            <input
              type="number"
              min={10}
              value={plan.metadata.plotWidth}
              onChange={(e) =>
                updateProjectMeta({ plotWidth: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[10px] text-slate-400">Plot Length ({u})</span>
            <input
              type="number"
              min={10}
              value={plan.metadata.plotLength}
              onChange={(e) =>
                updateProjectMeta({ plotLength: Number(e.target.value) })
              }
              className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono"
            />
          </label>
        </div>
      </div>

      <p className="text-[11px] text-slate-400">
        Select any room, wall, door, window, staircase, or furniture object in 2D or 3D to edit exact dimensions and materials.
      </p>
    </aside>
  );
}
