"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { PresentationHousePlan } from "./presentation.types";
import type { PresentationStep } from "./PresentationTimeline";
import { RoomMetricCard } from "./RoomMetricCard";
import { RadarChart } from "./RadarChart";
import { formatArea } from "@/lib/geometry/units";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Pause,
  Play,
  RotateCcw,
  X,
} from "lucide-react";

export function PresentationHUD({
  presPlan,
  steps,
  currentStepIndex,
  isPlaying,
  manualOverride,
  reducedQuality,
  walkthroughRoomId,
  onPlayPause,
  onNext,
  onPrev,
  onRestart,
  onSelectStep,
  onSelectWalkRoom,
  onResetCameraAuto,
  onToggleQuality,
  onScreenshot,
  onExit,
}: {
  presPlan: PresentationHousePlan;
  steps: PresentationStep[];
  currentStepIndex: number;
  isPlaying: boolean;
  manualOverride: boolean;
  reducedQuality: boolean;
  walkthroughRoomId: string | null;
  onPlayPause: () => void;
  onNext: () => void;
  onPrev: () => void;
  onRestart: () => void;
  onSelectStep: (idx: number) => void;
  onSelectWalkRoom: (roomId: string) => void;
  onResetCameraAuto: () => void;
  onToggleQuality: () => void;
  onScreenshot: () => void;
  onExit: () => void;
}) {
  const step = steps[currentStepIndex];
  const unit = presPlan.sourcePlan.metadata.measurementUnit;
  const activeRoom =
    step.kind === "room-showcase" && step.roomId
      ? presPlan.rooms.find((r) => r.id === step.roomId) ?? null
      : null;

  const stepNum = String(currentStepIndex + 1).padStart(2, "0");
  const totalSteps = String(steps.length).padStart(2, "0");
  const progressPct = ((currentStepIndex + 1) / Math.max(1, steps.length)) * 100;

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-5 text-slate-100">
      {/* Subtle Scan-line Architectural Frame */}
      <div className="pointer-events-none absolute inset-3 rounded-2xl border border-[#00D2FF]/15" />

      {/* Top Row */}
      <div className="relative z-10 flex items-start justify-between gap-4">
        {/* Top-left Branding */}
        <div className="pointer-events-auto rounded-xl border border-[#00D2FF]/30 bg-[#040812]/80 px-4 py-2.5 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#00D2FF] animate-pulse" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#00D2FF]">
              HomeCraft Presentation
            </span>
          </div>
          <div className="mt-0.5 text-base font-semibold text-white">
            {presPlan.name}
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            {isPlaying ? "TIMELINE PLAYING" : "PAUSED"} •{" "}
            {manualOverride ? "MANUAL CAMERA" : "GUIDED RIG"}
          </div>
        </div>

        {/* Top-right Step Indicator */}
        <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-[#00D2FF]/30 bg-[#040812]/80 px-4 py-2.5 backdrop-blur-md">
          <div className="text-right">
            <div className="font-mono text-sm font-bold text-[#00D2FF]">
              STEP {stepNum} / {totalSteps}
            </div>
            <div className="text-xs text-slate-300">{step.label}</div>
            <div className="mt-1.5 h-1 w-36 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-gradient-to-r from-[#3B82F6] to-[#00D2FF] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleQuality}
            className={`rounded-lg border px-2 py-1.5 text-[11px] font-mono ${
              reducedQuality
                ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
                : "border-slate-700 bg-slate-900 text-slate-300"
            }`}
            title="Toggle Reduced Quality Mode"
          >
            <Cpu className="h-3.5 w-3.5 inline mr-1" />
            {reducedQuality ? "LOW GPU" : "HIGH"}
          </button>
          <button
            type="button"
            onClick={onScreenshot}
            className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-200 hover:border-[#00D2FF]"
            title="Capture Presentation Screenshot"
          >
            <Camera className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onExit}
            className="flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1.5 text-xs text-rose-200 hover:bg-rose-500/25"
          >
            <X className="h-3.5 w-3.5" />
            Exit
          </button>
        </div>
      </div>

      {/* Middle Left & Right Floating Glassmorphic HUD Panels */}
      <div className="relative z-10 flex items-center justify-between gap-4 my-auto">
        <AnimatePresence mode="wait">
          {activeRoom && (
            <motion.div
              key={`left-${activeRoom.id}`}
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.4 }}
              className="pointer-events-auto w-72 rounded-2xl border border-[#00D2FF]/35 bg-[#040812]/80 p-5 backdrop-blur-md"
            >
              <div className="font-mono text-3xl font-bold text-[#00D2FF]/80">
                {activeRoom.index}
              </div>
              <div className="mt-1 text-xl font-semibold text-white">
                {activeRoom.name}
              </div>
              <div className="text-xs text-blue-300">{activeRoom.floorName}</div>

              <div className="mt-4 grid grid-cols-2 gap-2 border-y border-slate-800/80 py-3 font-mono text-xs">
                <div>
                  <span className="block text-[10px] text-slate-400">AREA</span>
                  <span className="text-white">
                    {formatArea(activeRoom.area, unit)}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400">
                    DIMENSIONS
                  </span>
                  <span className="text-white">
                    {activeRoom.dimensions.width.toFixed(1)}×
                    {activeRoom.dimensions.length.toFixed(1)} {unit}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400">
                    ORIENTATION
                  </span>
                  <span className="text-cyan-300">{activeRoom.orientation}</span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400">
                    CEILING
                  </span>
                  <span className="text-white">
                    {activeRoom.wallHeight.toFixed(1)} {unit}
                  </span>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-300">
                {activeRoom.summary}
              </p>
            </motion.div>
          )}

          {step.kind === "whole-cutaway" && (
            <motion.div
              key="left-cutaway"
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              className="pointer-events-auto w-80 rounded-2xl border border-[#00D2FF]/40 bg-[#040812]/85 p-5 backdrop-blur-md"
            >
              <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#00D2FF]">
                Architectural Synthesis
              </div>
              <h2 className="mt-1 text-2xl font-bold text-white">
                From Plan to Home
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3 font-mono text-xs">
                <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                  <span className="block text-[10px] text-slate-400">
                    TOTAL AREA
                  </span>
                  <span className="text-base font-bold text-[#00D2FF]">
                    {formatArea(presPlan.metadata.totalArea, unit)}
                  </span>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                  <span className="block text-[10px] text-slate-400">
                    TOTAL ROOMS
                  </span>
                  <span className="text-base font-bold text-white">
                    {presPlan.metadata.totalRooms}
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex-1" />

        <AnimatePresence mode="wait">
          {activeRoom && (
            <motion.div
              key={`right-${activeRoom.id}`}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.4 }}
              className="pointer-events-auto w-72 rounded-2xl border border-[#00D2FF]/35 bg-[#040812]/80 p-5 backdrop-blur-md"
            >
              <RoomMetricCard metric={activeRoom.metric} />
            </motion.div>
          )}

          {step.kind === "whole-cutaway" && (
            <motion.div
              key="right-radar"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              className="pointer-events-auto w-72 rounded-2xl border border-[#00D2FF]/40 bg-[#040812]/85 p-5 backdrop-blur-md"
            >
              <RadarChart
                metrics={presPlan.metadata.radarMetrics}
                overallScore={presPlan.metadata.overallScore}
              />
            </motion.div>
          )}

          {step.kind === "walkthrough-outro" && (
            <motion.div
              key="right-walk-presets"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              className="pointer-events-auto w-64 rounded-2xl border border-[#00D2FF]/35 bg-[#040812]/85 p-4 backdrop-blur-md space-y-2"
            >
              <div className="text-[11px] font-semibold uppercase tracking-widest text-[#00D2FF]">
                Interior Camera Presets
              </div>
              <div className="flex flex-col gap-1.5 max-h-60 overflow-y-auto">
                {presPlan.rooms.map((rm) => (
                  <button
                    key={rm.id}
                    type="button"
                    onClick={() => {
                      onResetCameraAuto();
                      onSelectWalkRoom(rm.id);
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-left text-xs transition ${
                      walkthroughRoomId === rm.id
                        ? "border-[#00D2FF] bg-[#00D2FF]/20 text-white"
                        : "border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    {rm.name}
                  </button>
                ))}
              </div>
              {manualOverride && (
                <button
                  type="button"
                  onClick={onResetCameraAuto}
                  className="w-full rounded-lg bg-[#00D2FF]/20 py-1.5 text-xs font-medium text-[#00D2FF] hover:bg-[#00D2FF]/30"
                >
                  Resume Guided Dolly
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Playback Timeline Bar */}
      <div className="relative z-10 pointer-events-auto mx-auto flex w-full max-w-4xl flex-col gap-2 rounded-2xl border border-[#00D2FF]/30 bg-[#040812]/85 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {steps.map((s) => (
            <button
              key={s.stepIndex}
              type="button"
              onClick={() => onSelectStep(s.stepIndex)}
              className={`shrink-0 rounded-md px-2.5 py-1 font-mono text-[10px] transition ${
                s.stepIndex === currentStepIndex
                  ? "bg-[#00D2FF] font-semibold text-[#040812]"
                  : "bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              }`}
            >
              {String(s.stepIndex + 1).padStart(2, "0")} {s.label.slice(0, 14)}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrev}
              disabled={currentStepIndex === 0}
              className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-200 hover:border-[#00D2FF] disabled:opacity-40"
              title="Previous Step"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onPlayPause}
              className="flex items-center gap-1.5 rounded-lg bg-[#00D2FF] px-4 py-2 text-xs font-semibold text-[#040812] hover:bg-cyan-300"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4" /> Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" /> Play
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={currentStepIndex >= steps.length - 1}
              className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-200 hover:border-[#00D2FF] disabled:opacity-40"
              title="Next Step"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:border-[#00D2FF]"
              title="Restart Presentation"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>

          <div className="text-xs text-slate-400">
            Drag anywhere to inspect manually • Click timeline chips to jump
          </div>
        </div>
      </div>
    </div>
  );
}
