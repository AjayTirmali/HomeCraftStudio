"use client";

import React from "react";
import { useHouseStore } from "@/store/houseStore";
import { useEditorStore } from "@/store/editorStore";
import { calculatePolygonBounds } from "@/lib/geometry/polygon";
import { toMeters } from "@/lib/geometry/units";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Compass,
  Eye,
  Flashlight,
  Footprints,
  MapPin,
  MousePointer,
  RotateCcw,
  RotateCw,
  Shield,
  Sun,
} from "lucide-react";

export function LiveWalkOverlay() {
  const plan = useHouseStore((s) => s.plan);
  const walkSpeed = useEditorStore((s) => s.walkSpeed);
  const eyeHeight = useEditorStore((s) => s.eyeHeight);
  const walkFov = useEditorStore((s) => s.walkFov);
  const headBob = useEditorStore((s) => s.headBob);
  const wallCollision = useEditorStore((s) => s.wallCollision);
  const flashlightOn = useEditorStore((s) => s.flashlightOn);
  const sunTimeOfDay = useEditorStore((s) => s.sunTimeOfDay);
  const pointerLockEnabled = useEditorStore((s) => s.pointerLockEnabled);
  const walkPlayerPose = useEditorStore((s) => s.walkPlayerPose);
  const setWalkSettings = useEditorStore((s) => s.setWalkSettings);
  const setWalkCommand = useEditorStore((s) => s.setWalkCommand);
  const teleportWalkTo = useEditorStore((s) => s.teleportWalkTo);

  if (!plan) return null;
  const unit = plan.metadata.measurementUnit;
  const activeFloor =
    plan.floors.find((f) => f.name === walkPlayerPose.floorName) ??
    plan.floors[0];

  const headingDeg =
    ((((-walkPlayerPose.yaw * 180) / Math.PI) % 360) + 360) % 360;

  // Mini-map scale
  const mapW = 148;
  const mapH = 148;
  const scale = Math.min(
    (mapW - 16) / Math.max(10, plan.metadata.plotWidth),
    (mapH - 16) / Math.max(10, plan.metadata.plotLength)
  );

  const bindHold = (cmdPatch: Partial<{ forward: number; right: number; turn: number; ascend: number }>) => ({
    onPointerDown: () => setWalkCommand(cmdPatch),
    onPointerUp: () =>
      setWalkCommand({ forward: 0, right: 0, turn: 0, ascend: 0 }),
    onPointerLeave: () =>
      setWalkCommand({ forward: 0, right: 0, turn: 0, ascend: 0 }),
  });

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4">
      {/* Top Row: Live Location + Mini-Map Radar */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto rounded-xl border border-cyan-500/30 bg-slate-950/85 px-3.5 py-2.5 backdrop-blur-md">
          <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
            <Footprints className="h-4 w-4" />
            <span>LIVE WALKING PREVIEW</span>
            <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono text-[10px] text-cyan-200">
              {Math.round(headingDeg)}°
            </span>
          </div>
          <div className="mt-1 flex items-center gap-3 text-xs text-slate-300">
            <span>
              Floor: <strong className="text-white">{walkPlayerPose.floorName}</strong>
            </span>
            <span>•</span>
            <span>
              Zone: <strong className="text-cyan-200">{walkPlayerPose.roomName}</strong>
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Drag mouse to look • WASD / Arrows to walk • Shift sprint • C crouch • Q/E turn
          </p>
        </div>

        {/* Mini-Map */}
        <div className="pointer-events-auto rounded-xl border border-slate-700/80 bg-slate-950/85 p-2 backdrop-blur-md">
          <div className="mb-1 flex items-center justify-between text-[10px] font-mono text-slate-400">
            <span className="flex items-center gap-1">
              <Compass className="h-3 w-3 text-cyan-400" />
              RADAR
            </span>
            <span>
              {walkPlayerPose.x.toFixed(0)}, {walkPlayerPose.z.toFixed(0)} {unit}
            </span>
          </div>
          <svg
            width={mapW}
            height={mapH}
            className="rounded-lg bg-[#050A15] border border-slate-800"
          >
            <g transform="translate(8, 8)">
              <rect
                x={0}
                y={0}
                width={plan.metadata.plotWidth * scale}
                height={plan.metadata.plotLength * scale}
                fill="none"
                stroke="rgba(56,189,248,0.25)"
                strokeDasharray="3 3"
              />
              {activeFloor?.rooms.map((rm) => (
                <polygon
                  key={rm.id}
                  points={rm.polygon2D
                    .map((p) => `${p.x * scale},${p.y * scale}`)
                    .join(" ")}
                  fill="rgba(59,130,246,0.16)"
                  stroke="rgba(56,189,248,0.5)"
                  strokeWidth={1}
                />
              ))}
              {plan.walls
                .filter((w) => w.floorId === activeFloor?.id)
                .map((w) => (
                  <line
                    key={w.id}
                    x1={w.start.x * scale}
                    y1={w.start.y * scale}
                    x2={w.end.x * scale}
                    y2={w.end.y * scale}
                    stroke="#E2E8F0"
                    strokeWidth={1.5}
                  />
                ))}
              {/* Player position & FOV cone */}
              <g
                transform={`translate(${walkPlayerPose.x * scale}, ${
                  walkPlayerPose.z * scale
                }) rotate(${headingDeg})`}
              >
                <polygon
                  points="0,0 -10,-22 10,-22"
                  fill="rgba(0, 210, 255, 0.28)"
                />
                <circle r={4} fill="#00D2FF" stroke="#040812" strokeWidth={1.5} />
              </g>
            </g>
          </svg>
        </div>
      </div>

      {/* Bottom Row: Virtual D-Pad + Quick Room Teleport + Sliders/Toggles */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        {/* Virtual D-Pad & Turn Controls */}
        <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-slate-700/80 bg-slate-950/90 p-3 backdrop-blur-md">
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              {...bindHold({ turn: 1 })}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800/90 text-slate-300 hover:bg-slate-700 active:bg-cyan-600"
              title="Turn Left (Q)"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              {...bindHold({ forward: 1 })}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800/90 text-cyan-300 hover:bg-slate-700 active:bg-cyan-600"
              title="Walk Forward (W)"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              {...bindHold({ turn: -1 })}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800/90 text-slate-300 hover:bg-slate-700 active:bg-cyan-600"
              title="Turn Right (E)"
            >
              <RotateCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              {...bindHold({ right: -1 })}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800/90 text-cyan-300 hover:bg-slate-700 active:bg-cyan-600"
              title="Strafe Left (A)"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              {...bindHold({ forward: -1 })}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800/90 text-cyan-300 hover:bg-slate-700 active:bg-cyan-600"
              title="Walk Backward (S)"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              {...bindHold({ right: 1 })}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800/90 text-cyan-300 hover:bg-slate-700 active:bg-cyan-600"
              title="Strafe Right (D)"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Quick Room Teleport */}
          <div className="max-w-[260px] space-y-1.5 border-l border-slate-800 pl-3">
            <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <MapPin className="h-3 w-3 text-cyan-400" />
              Instant Room Teleport
            </div>
            <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
              <button
                type="button"
                onClick={() =>
                  teleportWalkTo(
                    toMeters(plan.metadata.plotWidth * 0.45, unit),
                    0,
                    toMeters(2, unit),
                    Math.PI
                  )
                }
                className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200 hover:bg-cyan-500/20 hover:text-cyan-200"
              >
                Front Yard
              </button>
              {plan.floors.flatMap((fl) =>
                fl.rooms.map((rm) => {
                  const b = calculatePolygonBounds(rm.polygon2D);
                  return (
                    <button
                      key={rm.id}
                      type="button"
                      onClick={() =>
                        teleportWalkTo(
                          toMeters(b.centerX, unit),
                          toMeters(fl.elevation, unit),
                          toMeters(b.centerY, unit)
                        )
                      }
                      className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200 hover:bg-cyan-500/20 hover:text-cyan-200"
                    >
                      {fl.levelIndex > 0 ? `${fl.levelIndex + 1}F: ` : ""}
                      {rm.name}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Sliders & Walk Behaviour Controls */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-4 rounded-xl border border-slate-700/80 bg-slate-950/90 px-4 py-3 text-xs text-slate-300 backdrop-blur-md">
          <label className="flex flex-col gap-1">
            <span className="flex justify-between text-[10px] text-slate-400">
              <span>WALK SPEED</span>
              <span className="font-mono text-cyan-300">{walkSpeed.toFixed(1)} m/s</span>
            </span>
            <input
              type="range"
              min={1}
              max={14}
              step={0.5}
              value={walkSpeed}
              onChange={(e) =>
                setWalkSettings({ walkSpeed: Number(e.target.value) })
              }
              className="w-24 accent-cyan-400"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="flex justify-between text-[10px] text-slate-400">
              <span>EYE HEIGHT</span>
              <span className="font-mono text-cyan-300">{eyeHeight.toFixed(2)} m</span>
            </span>
            <input
              type="range"
              min={1.0}
              max={2.4}
              step={0.05}
              value={eyeHeight}
              onChange={(e) =>
                setWalkSettings({ eyeHeight: Number(e.target.value) })
              }
              className="w-24 accent-cyan-400"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="flex justify-between text-[10px] text-slate-400">
              <span>FOV</span>
              <span className="font-mono text-cyan-300">{walkFov}°</span>
            </span>
            <input
              type="range"
              min={45}
              max={105}
              step={1}
              value={walkFov}
              onChange={(e) =>
                setWalkSettings({ walkFov: Number(e.target.value) })
              }
              className="w-20 accent-cyan-400"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
              <span className="flex items-center gap-1">
                <Sun className="h-3 w-3 text-amber-400" />
                SUN
              </span>
              <span className="font-mono text-amber-300">{sunTimeOfDay}:00</span>
            </span>
            <input
              type="range"
              min={5}
              max={22}
              step={1}
              value={sunTimeOfDay}
              onChange={(e) =>
                setWalkSettings({ sunTimeOfDay: Number(e.target.value) })
              }
              className="w-20 accent-amber-400"
            />
          </label>

          <div className="flex items-center gap-1.5 border-l border-slate-800 pl-3">
            <button
              type="button"
              onClick={() =>
                setWalkSettings({ wallCollision: !wallCollision })
              }
              className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
                wallCollision
                  ? "border-cyan-500/40 bg-cyan-500/15 text-cyan-200"
                  : "border-slate-700 bg-slate-800 text-slate-400"
              }`}
              title="Toggle Wall Collision vs Ghost Mode"
            >
              <Shield className="h-3.5 w-3.5" />
              {wallCollision ? "Collision On" : "Ghost Mode"}
            </button>

            <button
              type="button"
              onClick={() => setWalkSettings({ headBob: !headBob })}
              className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
                headBob
                  ? "border-cyan-500/40 bg-cyan-500/15 text-cyan-200"
                  : "border-slate-700 bg-slate-800 text-slate-400"
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              Bob
            </button>

            <button
              type="button"
              onClick={() => setWalkSettings({ flashlightOn: !flashlightOn })}
              className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
                flashlightOn
                  ? "border-amber-400/50 bg-amber-500/20 text-amber-200"
                  : "border-slate-700 bg-slate-800 text-slate-400"
              }`}
            >
              <Flashlight className="h-3.5 w-3.5" />
              Light
            </button>

            <button
              type="button"
              onClick={() =>
                setWalkSettings({ pointerLockEnabled: !pointerLockEnabled })
              }
              className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
                pointerLockEnabled
                  ? "border-blue-400/50 bg-blue-500/20 text-blue-200"
                  : "border-slate-700 bg-slate-800 text-slate-400"
              }`}
              title="Toggle FPS Pointer Lock on click"
            >
              <MousePointer className="h-3.5 w-3.5" />
              FPS Lock
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
