"use client";

import React from "react";
import Link from "next/link";
import { useEditorStore, type QualityProfile } from "@/store/editorStore";
import { ArrowLeft, Cpu, Grid3X3, Sliders } from "lucide-react";

export default function SettingsPage() {
  const qualityProfile = useEditorStore((s) => s.qualityProfile);
  const setQualityProfile = useEditorStore((s) => s.setQualityProfile);
  const snapToGrid = useEditorStore((s) => s.snapToGrid);
  const snapToAngle = useEditorStore((s) => s.snapToAngle);
  const snapToEndpoint = useEditorStore((s) => s.snapToEndpoint);
  const gridSize = useEditorStore((s) => s.gridSize);
  const setSnapSettings = useEditorStore((s) => s.setSnapSettings);
  const walkSpeed = useEditorStore((s) => s.walkSpeed);
  const eyeHeight = useEditorStore((s) => s.eyeHeight);
  const setWalkSettings = useEditorStore((s) => s.setWalkSettings);

  return (
    <div className="min-h-screen bg-[#060A14] text-slate-100 p-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-xl font-bold text-white">
              HomeCraft Studio Preferences
            </h1>
            <p className="text-xs text-slate-400">
              Configure 3D rendering profiles, CAD snapping defaults, and Live Walk ergonomics.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 hover:border-cyan-400/50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
        </div>

        {/* Rendering Quality */}
        <section className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-cyan-300">
            <Cpu className="h-4 w-4" />
            3D Rendering Quality Profile
          </div>
          <div className="grid grid-cols-3 gap-3 text-xs">
            {(
              [
                {
                  id: "low",
                  title: "Low (Lightweight)",
                  desc: "Minimal shadows, 128px procedural maps, fast on integrated GPUs.",
                },
                {
                  id: "balanced",
                  title: "Balanced (Recommended)",
                  desc: "Standard soft shadows, 256px PBR maps, 60 FPS target.",
                },
                {
                  id: "high",
                  title: "High Detail",
                  desc: "2048px shadow maps, 512px procedural maps, multi-sample AA.",
                },
              ] as { id: QualityProfile; title: string; desc: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setQualityProfile(opt.id)}
                className={`rounded-xl border p-3 text-left transition ${
                  qualityProfile === opt.id
                    ? "border-cyan-400 bg-cyan-500/15"
                    : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                }`}
              >
                <div className="font-semibold text-white">{opt.title}</div>
                <p className="mt-1 text-[11px] text-slate-400">{opt.desc}</p>
              </button>
            ))}
          </div>
        </section>

        {/* CAD Snapping */}
        <section className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2 text-sm font-semibold text-cyan-300">
            <Grid3X3 className="h-4 w-4" />
            2D CAD Precision Defaults
          </div>
          <div className="grid grid-cols-2 gap-4">
            <label className="flex items-center justify-between rounded-lg bg-slate-900/60 px-3 py-2">
              <span>Snap to Grid</span>
              <input
                type="checkbox"
                checked={snapToGrid}
                onChange={(e) =>
                  setSnapSettings({ snapToGrid: e.target.checked })
                }
                className="accent-cyan-400"
              />
            </label>
            <label className="flex items-center justify-between rounded-lg bg-slate-900/60 px-3 py-2">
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
            <label className="flex items-center justify-between rounded-lg bg-slate-900/60 px-3 py-2">
              <span>Wall Endpoint Snap</span>
              <input
                type="checkbox"
                checked={snapToEndpoint}
                onChange={(e) =>
                  setSnapSettings({ snapToEndpoint: e.target.checked })
                }
                className="accent-cyan-400"
              />
            </label>
            <label className="flex items-center justify-between rounded-lg bg-slate-900/60 px-3 py-2">
              <span>Default Grid Step</span>
              <select
                value={gridSize}
                onChange={(e) =>
                  setSnapSettings({ gridSize: Number(e.target.value) })
                }
                className="rounded border border-slate-700 bg-slate-950 px-2 py-1"
              >
                <option value={0.5}>0.5</option>
                <option value={1}>1.0</option>
                <option value={2}>2.0</option>
              </select>
            </label>
          </div>
        </section>

        {/* Live Walk Defaults */}
        <section className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2 text-sm font-semibold text-cyan-300">
            <Sliders className="h-4 w-4" />
            Live Walking Preview Ergonomics
          </div>
          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="text-slate-400">
                Default Walk Speed ({walkSpeed.toFixed(1)} m/s)
              </span>
              <input
                type="range"
                min={1}
                max={12}
                step={0.5}
                value={walkSpeed}
                onChange={(e) =>
                  setWalkSettings({ walkSpeed: Number(e.target.value) })
                }
                className="mt-1 w-full accent-cyan-400"
              />
            </label>
            <label className="block">
              <span className="text-slate-400">
                Default Eye Height ({eyeHeight.toFixed(2)} m)
              </span>
              <input
                type="range"
                min={1.1}
                max={2.2}
                step={0.05}
                value={eyeHeight}
                onChange={(e) =>
                  setWalkSettings({ eyeHeight: Number(e.target.value) })
                }
                className="mt-1 w-full accent-cyan-400"
              />
            </label>
          </div>
        </section>
      </div>
    </div>
  );
}
