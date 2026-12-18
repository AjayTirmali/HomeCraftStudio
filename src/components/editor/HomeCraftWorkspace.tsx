"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useHouseStore } from "@/store/houseStore";
import {
  useEditorStore,
  type CameraPreset,
  type QualityProfile,
  type SectionMode,
  type WorkspaceTab,
} from "@/store/editorStore";
import { FloorPlanCanvas } from "./FloorPlan2D/FloorPlanCanvas";
import { LeftSidebar } from "./LeftSidebar";
import { PropertiesPanel } from "./PropertiesPanel";
import { LiveWalkOverlay } from "@/components/scene3d/LiveWalkOverlay";
import {
  clearLocalDraft,
  loadLocalDraft,
  saveLocalDraft,
} from "@/lib/storage/indexedDb";
import { housePlanSchema } from "@/lib/validation/housePlanSchema";
import { formatArea } from "@/lib/geometry/units";
import type { HousePlan } from "@/types/architecture";
import {
  ArrowLeft,
  BookmarkPlus,
  Box,
  Camera,
  Check,
  Columns2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileJson,
  Film,
  Footprints,
  Home,
  Layers,
  Paintbrush,
  Plus,
  Printer,
  Redo2,
  Save,
  Scissors,
  Square,
  Trash2,
  Undo2,
  Upload,
} from "lucide-react";

const HouseScene = dynamic(
  () => import("@/components/scene3d/HouseScene").then((m) => m.HouseScene),
  { ssr: false }
);

const PresentationMode = dynamic(
  () =>
    import("@/components/presentation/PresentationMode").then(
      (m) => m.PresentationMode
    ),
  { ssr: false }
);

export function HomeCraftWorkspace({
  initialPlan,
  initialTab,
}: {
  initialPlan: HousePlan;
  initialTab?: WorkspaceTab;
}) {
  const plan = useHouseStore((s) => s.plan);
  const setPlan = useHouseStore((s) => s.setPlan);
  const undo = useHouseStore((s) => s.undo);
  const redo = useHouseStore((s) => s.redo);
  const historyPast = useHouseStore((s) => s.historyPast);
  const historyFuture = useHouseStore((s) => s.historyFuture);
  const isDirty = useHouseStore((s) => s.isDirty);
  const saveStatus = useHouseStore((s) => s.saveStatus);
  const setSaveStatus = useHouseStore((s) => s.setSaveStatus);
  const markSaved = useHouseStore((s) => s.markSaved);
  const updateProjectMeta = useHouseStore((s) => s.updateProjectMeta);
  const addFloor = useHouseStore((s) => s.addFloor);
  const duplicateFloor = useHouseStore((s) => s.duplicateFloor);
  const removeFloor = useHouseStore((s) => s.removeFloor);
  const updateFloor = useHouseStore((s) => s.updateFloor);

  const activeTab = useEditorStore((s) => s.activeTab);
  const setActiveTab = useEditorStore((s) => s.setActiveTab);
  const floating3DBlockOpen = useEditorStore((s) => s.floating3DBlockOpen);
  const setFloating3DBlockOpen = useEditorStore(
    (s) => s.setFloating3DBlockOpen
  );
  const activeFloorId = useEditorStore((s) => s.activeFloorId);
  const setActiveFloorId = useEditorStore((s) => s.setActiveFloorId);
  const isolateActiveFloor = useEditorStore((s) => s.isolateActiveFloor);
  const setIsolateActiveFloor = useEditorStore((s) => s.setIsolateActiveFloor);
  const triggerCameraPreset = useEditorStore((s) => s.triggerCameraPreset);
  const sectionMode = useEditorStore((s) => s.sectionMode);
  const setSectionMode = useEditorStore((s) => s.setSectionMode);
  const cutawayHeightRatio = useEditorStore((s) => s.cutawayHeightRatio);
  const setCutawayHeightRatio = useEditorStore((s) => s.setCutawayHeightRatio);
  const qualityProfile = useEditorStore((s) => s.qualityProfile);
  const setQualityProfile = useEditorStore((s) => s.setQualityProfile);

  const [exportOpen, setExportOpen] = useState(false);
  const [recoveredDraftBanner, setRecoveredDraftBanner] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [versions, setVersions] = useState<
    { id: string; versionNumber: number; label: string; createdAt: string }[]
  >([]);

  const canvas2DRef = useRef<HTMLCanvasElement | null>(null);
  const canvas3DRef = useRef<HTMLCanvasElement | null>(null);

  // Hydrate initial plan & check IndexedDB recovery
  useEffect(() => {
    setPlan(initialPlan, true);
    setActiveFloorId(initialPlan.floors[0]?.id ?? "floor-0");
    if (initialTab) setActiveTab(initialTab);

    loadLocalDraft(initialPlan.id).then((draft) => {
      if (
        draft &&
        draft.dirty &&
        new Date(draft.savedAt) > new Date(initialPlan.metadata.updatedAt)
      ) {
        setPlan(draft.plan, false);
        setRecoveredDraftBanner(true);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPlan.id]);

  // Keyboard shortcuts (Ctrl+Z, Ctrl+Y, Ctrl+S)
  const saveProjectToServer = useCallback(async () => {
    const current = useHouseStore.getState().plan;
    if (!current) return;
    setSaveStatus("saving");
    try {
      const thumb = canvas2DRef.current?.toDataURL("image/png");
      const res = await fetch(`/api/projects/${current.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planJson: current, thumbnailData: thumb }),
      });
      if (!res.ok) throw new Error("Save failed");
      markSaved();
      await clearLocalDraft(current.id);
    } catch {
      setSaveStatus("error");
    }
  }, [markSaved, setSaveStatus]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveProjectToServer();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [redo, saveProjectToServer, undo]);

  // IndexedDB instant local draft + debounced PostgreSQL autosave
  useEffect(() => {
    if (!plan || !isDirty) return;
    saveLocalDraft(plan.id, plan, true);
    const timer = setTimeout(() => {
      saveProjectToServer();
    }, 2500);
    return () => clearTimeout(timer);
  }, [isDirty, plan, saveProjectToServer]);

  const loadVersions = async () => {
    if (!plan) return;
    setVersionsOpen((o) => !o);
    try {
      const res = await fetch(`/api/projects/${plan.id}/versions`);
      if (res.ok) {
        const data = await res.json();
        setVersions(data.versions ?? []);
      }
    } catch {
      // ignore
    }
  };

  const createVersionCheckpoint = async () => {
    if (!plan) return;
    const label = `Checkpoint ${new Date().toLocaleTimeString()}`;
    const res = await fetch(`/api/projects/${plan.id}/versions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label, planJson: plan }),
    });
    if (res.ok) {
      const data = await res.json();
      setVersions((v) => [data.version, ...v]);
    }
  };

  const restoreVersion = async (versionId: string) => {
    if (!plan) return;
    const res = await fetch(`/api/projects/${plan.id}/versions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restoreVersionId: versionId }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.project?.planJson) {
        setPlan(data.project.planJson, true);
        setVersionsOpen(false);
      }
    }
  };

  // Exports
  const handleExportJson = () => {
    if (!plan) return;
    const blob = new Blob([JSON.stringify(plan, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${plan.name.replace(/\s+/g, "_")}.homecraft.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExportOpen(false);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = housePlanSchema.safeParse(JSON.parse(text));
      if (!parsed.success) {
        alert("Invalid HomeCraft JSON schema.");
        return;
      }
      setPlan({ ...parsed.data, id: plan?.id ?? parsed.data.id }, false);
      setExportOpen(false);
    } catch {
      alert("Could not parse JSON file.");
    }
  };

  const handleExport2DPng = () => {
    const c = canvas2DRef.current;
    if (!c || !plan) return;
    const url = c.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${plan.name.replace(/\s+/g, "_")}_2D_Plan.png`;
    a.click();
    setExportOpen(false);
  };

  const handleExport3DPng = () => {
    const c = canvas3DRef.current;
    if (!c || !plan) return;
    const url = c.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${plan.name.replace(/\s+/g, "_")}_3D_View.png`;
    a.click();
    setExportOpen(false);
  };

  const handlePrintPdf = () => {
    setExportOpen(false);
    window.print();
  };

  if (!plan) return null;

  // Fullscreen Presentation Mode
  if (activeTab === "presentation") {
    return (
      <div className="h-screen w-screen overflow-hidden bg-[#040812]">
        <PresentationMode
          housePlan={plan}
          onExit={() => setActiveTab("split")}
        />
      </div>
    );
  }

  const tabs: { id: WorkspaceTab; label: string; icon: React.ReactNode }[] = [
    { id: "2d", label: "2D Plan", icon: <Square className="h-3.5 w-3.5" /> },
    { id: "split", label: "Split 2D+3D", icon: <Columns2 className="h-3.5 w-3.5" /> },
    { id: "3d", label: "3D Studio", icon: <Box className="h-3.5 w-3.5" /> },
    { id: "walk", label: "Live Walk", icon: <Footprints className="h-3.5 w-3.5" /> },
    { id: "interior", label: "Interior", icon: <Paintbrush className="h-3.5 w-3.5" /> },
    { id: "exterior", label: "Exterior", icon: <Home className="h-3.5 w-3.5" /> },
    { id: "presentation", label: "Presentation", icon: <Film className="h-3.5 w-3.5" /> },
  ];

  const show2D = activeTab === "2d" || activeTab === "split";
  const show3D =
    activeTab === "split" ||
    activeTab === "3d" ||
    activeTab === "walk" ||
    activeTab === "interior" ||
    activeTab === "exterior";

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#070B14] text-slate-100">
      {/* TOP TOOLBAR */}
      <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-slate-800 bg-[#0B1120] px-3">
        {/* Left: Back + Name + Save Status */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/dashboard"
            className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:border-cyan-500/40 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Projects
          </Link>

          <input
            type="text"
            value={plan.name}
            onChange={(e) => updateProjectMeta({ name: e.target.value })}
            className="w-44 rounded border border-transparent bg-transparent px-2 py-1 text-sm font-semibold text-white hover:border-slate-700 focus:border-cyan-500 focus:bg-slate-900 focus:outline-none"
          />

          <button
            type="button"
            onClick={saveProjectToServer}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs hover:border-cyan-400/50"
          >
            <Save className="h-3.5 w-3.5 text-cyan-400" />
            <span>
              {saveStatus === "saving"
                ? "Saving..."
                : saveStatus === "saved"
                ? "Saved"
                : saveStatus === "error"
                ? "Retry Save"
                : "Save*"}
            </span>
          </button>

          <div className="flex items-center gap-1 border-l border-slate-800 pl-2">
            <button
              type="button"
              onClick={undo}
              disabled={historyPast.length === 0}
              className="rounded p-1.5 text-slate-300 hover:bg-slate-800 disabled:opacity-35"
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={historyFuture.length === 0}
              className="rounded p-1.5 text-slate-300 hover:bg-slate-800 disabled:opacity-35"
              title="Redo (Ctrl+Y)"
            >
              <Redo2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Center: View Tabs / Blocks */}
        <nav className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-950/80 p-1">
          {tabs.map((t) => {
            const isSelected = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  isSelected
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                    : t.id === "presentation"
                    ? "bg-[#00D2FF]/15 text-[#00D2FF] hover:bg-[#00D2FF]/25"
                    : "text-slate-400 hover:text-slate-100"
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Floating 3D Block + Versions + Quality + Export */}
        <div className="relative flex items-center gap-2">
          {activeTab === "2d" && (
            <button
              type="button"
              onClick={() => setFloating3DBlockOpen(!floating3DBlockOpen)}
              className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs ${
                floating3DBlockOpen
                  ? "border-cyan-400 bg-cyan-500/20 text-cyan-200"
                  : "border-slate-700 bg-slate-900 text-slate-300"
              }`}
              title="Open 3D in a separate floating block"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              3D Block
            </button>
          )}

          <select
            value={qualityProfile}
            onChange={(e) => setQualityProfile(e.target.value as QualityProfile)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-300"
            title="3D Rendering Quality Profile"
          >
            <option value="low">Low GPU</option>
            <option value="balanced">Balanced</option>
            <option value="high">High Detail</option>
          </select>

          <button
            type="button"
            onClick={loadVersions}
            className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-cyan-400/50"
            title="Project Versions"
          >
            <BookmarkPlus className="h-3.5 w-3.5 text-cyan-400" />
            Versions
          </button>

          <button
            type="button"
            onClick={() => setExportOpen((o) => !o)}
            className="flex items-center gap-1 rounded-lg bg-cyan-600 px-3 py-1 text-xs font-semibold text-white hover:bg-cyan-500"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>

          {/* Versions Popover */}
          {versionsOpen && (
            <div className="absolute right-20 top-10 z-50 w-72 rounded-xl border border-slate-700 bg-slate-950 p-3 shadow-2xl">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-cyan-300">
                  Saved Versions
                </span>
                <button
                  type="button"
                  onClick={createVersionCheckpoint}
                  className="rounded bg-cyan-600 px-2 py-0.5 text-[11px] text-white hover:bg-cyan-500"
                >
                  + Checkpoint
                </button>
              </div>
              <div className="max-h-48 space-y-1.5 overflow-y-auto">
                {versions.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between rounded border border-slate-800 bg-slate-900 p-2 text-[11px]"
                  >
                    <div>
                      <div className="font-medium text-slate-200">
                        v{v.versionNumber} — {v.label}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {new Date(v.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => restoreVersion(v.id)}
                      className="rounded bg-slate-800 px-2 py-1 text-cyan-300 hover:bg-slate-700"
                    >
                      Restore
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Export Dropdown */}
          {exportOpen && (
            <div className="absolute right-0 top-10 z-50 w-64 rounded-xl border border-slate-700 bg-slate-950 p-2 text-xs shadow-2xl">
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Available Exports
              </div>
              <button
                type="button"
                onClick={handleExportJson}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-slate-800"
              >
                <FileJson className="h-4 w-4 text-cyan-400" />
                Export Canonical JSON
              </button>
              <label className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-slate-800">
                <Upload className="h-4 w-4 text-cyan-400" />
                Import Project JSON
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportJson}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={handleExport2DPng}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-slate-800"
              >
                <Camera className="h-4 w-4 text-cyan-400" />
                2D Floor Plan PNG
              </button>
              <button
                type="button"
                onClick={handleExport3DPng}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-slate-800"
              >
                <Camera className="h-4 w-4 text-emerald-400" />
                3D Viewport Screenshot
              </button>
              <button
                type="button"
                onClick={handlePrintPdf}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-slate-800"
              >
                <Printer className="h-4 w-4 text-amber-400" />
                Print / Save PDF Plan
              </button>
              <div className="mt-1 border-t border-slate-800 px-2.5 pt-2 pb-1 text-[10px] text-slate-500">
                Planned CAD Formats: GLB / OBJ / DXF interchange
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Draft Recovery Banner */}
      {recoveredDraftBanner && (
        <div className="flex items-center justify-between border-b border-amber-500/30 bg-amber-500/15 px-4 py-1.5 text-xs text-amber-200">
          <span>
            Recovered unsaved architectural edits from local IndexedDB autosave.
          </span>
          <button
            type="button"
            onClick={() => setRecoveredDraftBanner(false)}
            className="flex items-center gap-1 rounded bg-amber-500/20 px-2 py-0.5 text-[11px]"
          >
            <Check className="h-3 w-3" /> Dismiss
          </button>
        </div>
      )}

      {/* MAIN WORKSPACE */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {activeTab !== "walk" && <LeftSidebar />}

        {/* Center 2D / Split / 3D / Walk Viewport */}
        <main className="relative flex min-w-0 flex-1 overflow-hidden">
          {show2D && (
            <div
              className={`relative h-full ${
                activeTab === "split" ? "w-1/2 border-r border-slate-800" : "w-full"
              }`}
            >
              <FloorPlanCanvas canvasRefExternal={canvas2DRef} />
            </div>
          )}

          {show3D && (
            <div
              className={`relative h-full ${
                activeTab === "split" ? "w-1/2" : "w-full"
              }`}
            >
              <HouseScene
                mode={activeTab === "walk" ? "walk" : "orbit"}
                canvasDomRef={canvas3DRef}
              />

              {activeTab === "walk" && <LiveWalkOverlay />}

              {/* 3D Camera & Cutaway Control Strip */}
              {activeTab !== "walk" && (
                <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                  <div className="pointer-events-auto flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-950/85 p-1 text-[11px] backdrop-blur">
                    {(
                      [
                        { id: "iso", label: "Iso" },
                        { id: "top", label: "Top" },
                        { id: "front", label: "Front" },
                        { id: "rear", label: "Rear" },
                        { id: "left", label: "Left" },
                        { id: "right", label: "Right" },
                      ] as { id: CameraPreset; label: string }[]
                    ).map((cam) => (
                      <button
                        key={cam.id}
                        type="button"
                        onClick={() => triggerCameraPreset(cam.id)}
                        className="rounded px-2 py-1 text-slate-300 hover:bg-slate-800 hover:text-cyan-300"
                      >
                        {cam.label}
                      </button>
                    ))}
                  </div>

                  <div className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950/85 px-2.5 py-1 text-[11px] backdrop-blur">
                    <Scissors className="h-3.5 w-3.5 text-cyan-400" />
                    <select
                      value={sectionMode}
                      onChange={(e) =>
                        setSectionMode(e.target.value as SectionMode)
                      }
                      className="bg-transparent text-slate-200 focus:outline-none"
                    >
                      <option value="none" className="bg-slate-900">
                        Full Building
                      </option>
                      <option
                        value="horizontal-cutaway"
                        className="bg-slate-900"
                      >
                        Horizontal Cutaway
                      </option>
                      <option value="vertical-section" className="bg-slate-900">
                        Vertical Section
                      </option>
                      <option value="exploded" className="bg-slate-900">
                        Exploded Floors
                      </option>
                    </select>
                    {(sectionMode === "horizontal-cutaway" ||
                      sectionMode === "vertical-section") && (
                      <input
                        type="range"
                        min={0.2}
                        max={1}
                        step={0.05}
                        value={cutawayHeightRatio}
                        onChange={(e) =>
                          setCutawayHeightRatio(Number(e.target.value))
                        }
                        className="w-20 accent-cyan-400"
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Separate Floating 3D Block when in 2D Plan mode */}
          {activeTab === "2d" && floating3DBlockOpen && (
            <div className="absolute right-4 top-4 z-30 flex h-80 w-[420px] flex-col overflow-hidden rounded-2xl border border-cyan-500/50 bg-slate-950 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-3 py-1.5 text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-cyan-300">
                  <Box className="h-3.5 w-3.5" />
                  Live 3D Preview Block
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab("3d")}
                    className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-200 hover:bg-slate-700"
                  >
                    Expand Tab
                  </button>
                  <button
                    type="button"
                    onClick={() => setFloating3DBlockOpen(false)}
                    className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400 hover:text-white"
                  >
                    Close
                  </button>
                </div>
              </div>
              <div className="flex-1">
                <HouseScene mode="orbit" canvasDomRef={canvas3DRef} />
              </div>
            </div>
          )}
        </main>

        {activeTab !== "walk" && <PropertiesPanel />}
      </div>

      {/* BOTTOM FLOOR & STATUS BAR */}
      <footer className="flex h-10 shrink-0 items-center justify-between border-t border-slate-800 bg-[#0B1120] px-3 text-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <span className="flex items-center gap-1 pr-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <Layers className="h-3.5 w-3.5 text-cyan-400" />
            Floors:
          </span>
          {plan.floors.map((fl) => {
            const isActive = fl.id === activeFloorId;
            return (
              <div
                key={fl.id}
                className={`flex items-center gap-1 rounded-lg border px-2 py-1 ${
                  isActive
                    ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-200"
                    : "border-slate-800 bg-slate-900 text-slate-400"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveFloorId(fl.id)}
                  className="font-medium"
                >
                  {fl.name}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateFloor(fl.id, { visible: !fl.visible })
                  }
                  className="ml-1 text-slate-400 hover:text-white"
                  title="Toggle Floor Visibility"
                >
                  {fl.visible ? (
                    <Eye className="h-3 w-3" />
                  ) : (
                    <EyeOff className="h-3 w-3 text-rose-400" />
                  )}
                </button>
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => {
              const nid = addFloor();
              if (nid) setActiveFloorId(nid);
            }}
            className="flex items-center gap-1 rounded-lg border border-dashed border-slate-700 px-2 py-1 text-[11px] text-cyan-300 hover:border-cyan-400"
          >
            <Plus className="h-3 w-3" /> Add Floor
          </button>

          <button
            type="button"
            onClick={() => {
              const nid = duplicateFloor(activeFloorId);
              if (nid) setActiveFloorId(nid);
            }}
            className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
            title="Duplicate Active Floor Above"
          >
            <Copy className="h-3 w-3" /> Copy Floor
          </button>

          {plan.floors.length > 1 && (
            <button
              type="button"
              onClick={() => {
                const next = plan.floors.find((f) => f.id !== activeFloorId);
                removeFloor(activeFloorId);
                if (next) setActiveFloorId(next.id);
              }}
              className="rounded p-1 text-rose-400 hover:bg-rose-500/20"
              title="Delete Active Floor"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsolateActiveFloor(!isolateActiveFloor)}
            className={`ml-2 rounded-lg border px-2.5 py-1 text-[11px] ${
              isolateActiveFloor
                ? "border-amber-400/50 bg-amber-500/20 text-amber-200"
                : "border-slate-800 bg-slate-900 text-slate-400"
            }`}
          >
            {isolateActiveFloor ? "Isolated Floor" : "Show All Floors"}
          </button>
        </div>

        <div className="flex items-center gap-4 font-mono text-[11px] text-slate-400">
          <span>
            Plot: {plan.metadata.plotWidth}×{plan.metadata.plotLength}{" "}
            {plan.metadata.measurementUnit}
          </span>
          <span className="text-cyan-300">
            Area:{" "}
            {formatArea(plan.metadata.totalArea, plan.metadata.measurementUnit)}
          </span>
        </div>
      </footer>
    </div>
  );
}
