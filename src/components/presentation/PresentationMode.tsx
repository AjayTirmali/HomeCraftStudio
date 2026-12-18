"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { HousePlan } from "@/types/architecture";
import type { PresentationHousePlan } from "./presentation.types";
import { adaptHousePlanToPresentation } from "./presentationAdapter";
import { buildPresentationTimeline } from "./PresentationTimeline";
import { HouseScene3D } from "./HouseScene3D";
import { PresentationHUD } from "./PresentationHUD";

export function PresentationMode({
  housePlan,
  onExit,
}: {
  housePlan: HousePlan | PresentationHousePlan;
  onExit: () => void;
}) {
  const presPlan = useMemo<PresentationHousePlan>(() => {
    if ("sourcePlan" in housePlan) return housePlan;
    return adaptHousePlanToPresentation(housePlan);
  }, [housePlan]);

  const steps = useMemo(() => buildPresentationTimeline(presPlan), [presPlan]);
  const [stepIndex, setStepIndex] = useState(0);
  const [stepElapsedSec, setStepElapsedSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [manualOverride, setManualOverride] = useState(false);
  const [reducedQuality, setReducedQuality] = useState(false);
  const [walkthroughRoomId, setWalkthroughRoomId] = useState<string | null>(
    presPlan.rooms[0]?.id ?? null
  );
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const currentStep = steps[stepIndex] ?? steps[0];

  // Deterministic timeline clock
  useEffect(() => {
    if (!isPlaying) return;
    let last = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setStepElapsedSec((prev) => {
        const next = prev + dt;
        if (next >= currentStep.durationSec) {
          if (stepIndex < steps.length - 1) {
            setStepIndex((i) => Math.min(steps.length - 1, i + 1));
            setManualOverride(false);
            return 0;
          } else {
            setIsPlaying(false);
            return currentStep.durationSec;
          }
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [currentStep.durationSec, isPlaying, stepIndex, steps.length]);

  const jumpToStep = (idx: number) => {
    const clamped = Math.max(0, Math.min(steps.length - 1, idx));
    setStepIndex(clamped);
    setStepElapsedSec(0);
    setManualOverride(false);
  };

  const handleScreenshot = () => {
    const c = canvasRef.current;
    if (!c) return;
    const url = c.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${presPlan.name.replace(/\s+/g, "_")}_presentation.png`;
    a.click();
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#040812]">
      <HouseScene3D
        presPlan={presPlan}
        step={currentStep}
        stepElapsedSec={stepElapsedSec}
        manualOverride={manualOverride}
        onManualInteract={() => setManualOverride(true)}
        walkthroughRoomId={walkthroughRoomId}
        reducedQuality={reducedQuality}
        canvasRef={canvasRef}
      />

      <PresentationHUD
        presPlan={presPlan}
        steps={steps}
        currentStepIndex={stepIndex}
        isPlaying={isPlaying}
        manualOverride={manualOverride}
        reducedQuality={reducedQuality}
        walkthroughRoomId={walkthroughRoomId}
        onPlayPause={() => setIsPlaying((p) => !p)}
        onNext={() => jumpToStep(stepIndex + 1)}
        onPrev={() => jumpToStep(stepIndex - 1)}
        onRestart={() => {
          jumpToStep(0);
          setIsPlaying(true);
        }}
        onSelectStep={jumpToStep}
        onSelectWalkRoom={(rid) => setWalkthroughRoomId(rid)}
        onResetCameraAuto={() => setManualOverride(false)}
        onToggleQuality={() => setReducedQuality((q) => !q)}
        onScreenshot={handleScreenshot}
        onExit={onExit}
      />
    </div>
  );
}
