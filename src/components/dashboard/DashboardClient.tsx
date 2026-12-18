"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import type { HousePlan } from "@/types/architecture";
import type { TemplateId } from "@/features/project-management/templates";
import { formatArea } from "@/lib/geometry/units";
import {
  Box,
  Compass,
  Copy,
  Edit3,
  Film,
  FolderOpen,
  Footprints,
  Layers,
  Plus,
  Settings,
  Trash2,
  Upload,
  X,
} from "lucide-react";

export interface DashboardProjectItem {
  id: string;
  name: string;
  buildingType: string;
  plotWidth: number;
  plotLength: number;
  measurementUnit: string;
  totalFloors: number;
  ceilingHeight: number;
  totalArea: number;
  thumbnailData: string | null;
  updatedAt: string;
  planJson: HousePlan;
}

interface NewProjectFormValues {
  name: string;
  plotWidth: number;
  plotLength: number;
  measurementUnit: "ft" | "m";
  totalFloors: number;
  buildingType: "villa" | "duplex" | "apartment" | "bungalow" | "townhouse" | "custom";
  ceilingHeight: number;
  templateId: TemplateId;
}

function PlanThumbnailSvg({ plan }: { plan: HousePlan }) {
  const w = 240;
  const h = 135;
  const scale = Math.min(
    (w - 24) / Math.max(10, plan.metadata.plotWidth),
    (h - 24) / Math.max(10, plan.metadata.plotLength)
  );
  const ox = (w - plan.metadata.plotWidth * scale) / 2;
  const oy = (h - plan.metadata.plotLength * scale) / 2;
  const f0 = plan.floors[0];

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-full w-full bg-[#060B16]">
      <g transform={`translate(${ox}, ${oy})`}>
        <rect
          x={0}
          y={0}
          width={plan.metadata.plotWidth * scale}
          height={plan.metadata.plotLength * scale}
          fill="none"
          stroke="rgba(56, 189, 248, 0.28)"
          strokeDasharray="3 3"
        />
        {f0?.rooms.map((rm) => (
          <polygon
            key={rm.id}
            points={rm.polygon2D
              .map((p) => `${p.x * scale},${p.y * scale}`)
              .join(" ")}
            fill="rgba(59, 130, 246, 0.16)"
            stroke="rgba(0, 210, 255, 0.65)"
            strokeWidth={1.2}
          />
        ))}
        {plan.walls
          .filter((wl) => wl.floorId === f0?.id)
          .map((wl) => (
            <line
              key={wl.id}
              x1={wl.start.x * scale}
              y1={wl.start.y * scale}
              x2={wl.end.x * scale}
              y2={wl.end.y * scale}
              stroke="#E2E8F0"
              strokeWidth={1.6}
            />
          ))}
      </g>
    </svg>
  );
}

export function DashboardClient({
  initialProjects,
}: {
  initialProjects: DashboardProjectItem[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<DashboardProjectItem[]>(initialProjects);
  const [createOpen, setCreateOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const { register, handleSubmit, watch, setValue, formState: { isSubmitting } } =
    useForm<NewProjectFormValues>({
      defaultValues: {
        name: "Contemporary Residence",
        plotWidth: 45,
        plotLength: 60,
        measurementUnit: "ft",
        totalFloors: 2,
        buildingType: "villa",
        ceilingHeight: 10,
        templateId: "modern-villa",
      },
    });

  const unitWatch = watch("measurementUnit");

  const onCreateSubmit = async (values: NewProjectFormValues) => {
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...values,
        plotWidth: Number(values.plotWidth),
        plotLength: Number(values.plotLength),
        totalFloors: Number(values.totalFloors),
        ceilingHeight: Number(values.ceilingHeight),
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setCreateOpen(false);
      router.push(`/editor/${data.project.id}`);
    }
  };

  const handleDuplicate = async (id: string) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/projects/${id}/duplicate`, {
        method: "POST",
      });
      if (res.ok) {
        const data = await res.json();
        setItems((prev) => [data.project, ...prev]);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleRenameSubmit = async (id: string) => {
    if (!renameValue.trim()) {
      setRenamingId(null);
      return;
    }
    const res = await fetch(`/api/projects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: renameValue.trim() }),
    });
    if (res.ok) {
      const data = await res.json();
      setItems((prev) =>
        prev.map((p) => (p.id === id ? { ...p, name: data.project.name } : p))
      );
    }
    setRenamingId(null);
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
      if (res.ok) {
        setItems((prev) => prev.filter((p) => p.id !== id));
      }
    } finally {
      setBusyId(null);
      setConfirmDeleteId(null);
    }
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const importedPlan = JSON.parse(text);
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ importedPlan }),
      });
      if (res.ok) {
        const data = await res.json();
        setItems((prev) => [data.project, ...prev]);
      } else {
        alert("Imported JSON did not pass HomeCraft architectural schema validation.");
      }
    } catch {
      alert("Failed to read JSON file.");
    }
  };

  return (
    <div className="min-h-screen bg-[#060A14] text-slate-100">
      {/* Top Workspace Header */}
      <header className="border-b border-slate-800/80 bg-[#0B1120]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-500/15 text-cyan-300">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">
                HomeCraft <span className="text-cyan-400">Studio</span>
              </h1>
              <p className="text-xs text-slate-400">
                2D-to-3D Architectural Floor Planning & Visualization Workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/presentation"
              className="flex items-center gap-1.5 rounded-xl border border-[#00D2FF]/40 bg-[#00D2FF]/10 px-3.5 py-2 text-xs font-medium text-[#00D2FF] hover:bg-[#00D2FF]/20"
            >
              <Film className="h-4 w-4" />
              Sample Presentation
            </Link>
            <Link
              href="/settings"
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300 hover:border-slate-600"
            >
              <Settings className="h-4 w-4" />
              Preferences
            </Link>
            <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300 hover:border-cyan-500/40">
              <Upload className="h-4 w-4 text-cyan-400" />
              Import JSON
              <input
                type="file"
                accept=".json"
                onChange={handleImportJson}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 hover:bg-cyan-400"
            >
              <Plus className="h-4 w-4" />
              New House Project
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-white">
              Architectural Projects
            </h2>
            <p className="text-xs text-slate-400">
              Open any project in Split CAD+3D, Dedicated 3D Studio, Live Walking Preview, or Cinematic Presentation.
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 font-mono text-xs text-slate-300">
            {items.length} {items.length === 1 ? "Project" : "Projects"}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((proj) => {
            const unit = proj.measurementUnit === "m" ? "m" : "ft";
            return (
              <div
                key={proj.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1120] transition hover:border-cyan-500/40"
              >
                {/* Thumbnail */}
                <Link
                  href={`/editor/${proj.id}`}
                  className="relative h-40 w-full overflow-hidden border-b border-slate-800"
                >
                  <PlanThumbnailSvg plan={proj.planJson} />
                  <div className="absolute right-2.5 top-2.5 rounded-md border border-slate-700 bg-slate-950/85 px-2 py-0.5 font-mono text-[10px] uppercase text-cyan-300">
                    {proj.buildingType}
                  </div>
                </Link>

                {/* Details */}
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    {renamingId === proj.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleRenameSubmit(proj.id);
                        }}
                        className="flex flex-1 gap-1"
                      >
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          autoFocus
                          className="w-full rounded border border-cyan-500 bg-slate-900 px-2 py-1 text-sm text-white focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="rounded bg-cyan-500 px-2 text-xs font-semibold text-slate-950"
                        >
                          Save
                        </button>
                      </form>
                    ) : (
                      <h3 className="truncate text-base font-semibold text-white">
                        {proj.name}
                      </h3>
                    )}

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(proj.id);
                          setRenameValue(proj.name);
                        }}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                        title="Rename"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === proj.id}
                        onClick={() => handleDuplicate(proj.id)}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-cyan-300"
                        title="Duplicate Project"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(proj.id)}
                        className="rounded p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-400"
                        title="Delete Project"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Metrics Row */}
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-slate-800/80 bg-slate-950/60 p-2.5 font-mono text-[11px]">
                    <div>
                      <span className="block text-[9px] text-slate-500">PLOT</span>
                      <span className="text-slate-200">
                        {proj.plotWidth}×{proj.plotLength} {unit}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[9px] text-slate-500">BUILT-UP</span>
                      <span className="text-cyan-300">
                        {formatArea(proj.totalArea, unit)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[9px] text-slate-500">FLOORS</span>
                      <span className="flex items-center gap-1 text-slate-200">
                        <Layers className="h-3 w-3 text-cyan-400" />
                        {proj.totalFloors}
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 text-[11px] text-slate-500">
                    Updated{" "}
                    {new Date(proj.updatedAt).toLocaleString("en-US", {
                      timeZone: "UTC",
                    })}{" "}
                    UTC
                  </div>

                  {/* Quick Mode Launchers */}
                  <div className="mt-4 grid grid-cols-4 gap-1.5 border-t border-slate-800/80 pt-3 text-[11px]">
                    <Link
                      href={`/editor/${proj.id}`}
                      className="flex items-center justify-center gap-1 rounded-lg bg-cyan-500/15 py-1.5 font-medium text-cyan-300 hover:bg-cyan-500/25"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      Editor
                    </Link>
                    <Link
                      href={`/editor/${proj.id}?tab=3d`}
                      className="flex items-center justify-center gap-1 rounded-lg bg-slate-800/90 py-1.5 text-slate-200 hover:bg-slate-700"
                    >
                      <Box className="h-3.5 w-3.5" />
                      3D
                    </Link>
                    <Link
                      href={`/editor/${proj.id}?tab=walk`}
                      className="flex items-center justify-center gap-1 rounded-lg bg-slate-800/90 py-1.5 text-slate-200 hover:bg-slate-700"
                    >
                      <Footprints className="h-3.5 w-3.5" />
                      Walk
                    </Link>
                    <Link
                      href={`/editor/${proj.id}?tab=presentation`}
                      className="flex items-center justify-center gap-1 rounded-lg bg-blue-500/20 py-1.5 text-blue-300 hover:bg-blue-500/30"
                    >
                      <Film className="h-3.5 w-3.5" />
                      Cinema
                    </Link>
                  </div>

                  {/* Delete Confirmation Inline */}
                  {confirmDeleteId === proj.id && (
                    <div className="mt-3 flex items-center justify-between rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                      <span>Delete this project permanently?</span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded bg-slate-800 px-2 py-1 text-[11px]"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(proj.id)}
                          className="rounded bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white"
                        >
                          Confirm
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* New Project Creation Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-[#0B1120] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                Create New House Project
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit(onCreateSubmit)}
              className="space-y-4 text-xs"
            >
              <label className="block">
                <span className="text-slate-300">Project Name</span>
                <input
                  {...register("name", { required: true })}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-3 gap-3">
                <label className="block">
                  <span className="text-slate-300">Measurement System</span>
                  <select
                    {...register("measurementUnit")}
                    onChange={(e) => {
                      const nextU = e.target.value as "ft" | "m";
                      setValue("measurementUnit", nextU);
                      if (nextU === "m") {
                        setValue("plotWidth", 14);
                        setValue("plotLength", 18);
                        setValue("ceilingHeight", 3.0);
                      } else {
                        setValue("plotWidth", 45);
                        setValue("plotLength", 60);
                        setValue("ceilingHeight", 10);
                      }
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-white"
                  >
                    <option value="ft">Feet / Inches (ft)</option>
                    <option value="m">Metric (meters)</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-slate-300">
                    Plot Width ({unitWatch})
                  </span>
                  <input
                    type="number"
                    step="0.5"
                    {...register("plotWidth", { required: true, min: 10 })}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-white"
                  />
                </label>

                <label className="block">
                  <span className="text-slate-300">
                    Plot Length ({unitWatch})
                  </span>
                  <input
                    type="number"
                    step="0.5"
                    {...register("plotLength", { required: true, min: 10 })}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-white"
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <label className="block">
                  <span className="text-slate-300">Number of Floors</span>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    {...register("totalFloors", { required: true })}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-white"
                  />
                </label>

                <label className="block">
                  <span className="text-slate-300">
                    Ceiling Height ({unitWatch})
                  </span>
                  <input
                    type="number"
                    step="0.5"
                    {...register("ceilingHeight", { required: true, min: 2 })}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-white"
                  />
                </label>

                <label className="block">
                  <span className="text-slate-300">Building Type</span>
                  <select
                    {...register("buildingType")}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-white"
                  >
                    <option value="villa">Villa</option>
                    <option value="duplex">Duplex</option>
                    <option value="bungalow">Bungalow</option>
                    <option value="townhouse">Townhouse</option>
                    <option value="apartment">Apartment</option>
                    <option value="custom">Custom</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="text-slate-300">Initial Design Template</span>
                <select
                  {...register("templateId")}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                >
                  <option value="modern-villa">
                    Modern Two-Storey Villa (Furnished Starter)
                  </option>
                  <option value="urban-duplex">
                    Compact Urban Duplex
                  </option>
                  <option value="courtyard-home">
                    Courtyard Sloped-Roof Residence
                  </option>
                  <option value="blank">
                    Blank Architectural Canvas (Draw from Scratch)
                  </option>
                </select>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-xl bg-cyan-500 px-5 py-2 font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
                >
                  {isSubmitting ? "Creating..." : "Create & Open Editor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
