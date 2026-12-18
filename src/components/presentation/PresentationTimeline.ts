import type { PresentationHousePlan } from "./presentation.types";

export type PresentationPhaseKind =
  | "blueprint-extrude"
  | "room-showcase"
  | "whole-cutaway"
  | "walkthrough-outro";

export interface PresentationStep {
  stepIndex: number;
  label: string;
  kind: PresentationPhaseKind;
  roomId?: string;
  durationSec: number;
}

export function buildPresentationTimeline(
  presPlan: PresentationHousePlan
): PresentationStep[] {
  const steps: PresentationStep[] = [
    {
      stepIndex: 0,
      label: "2D Blueprint to 3D Extrusion",
      kind: "blueprint-extrude",
      durationSec: 6.0,
    },
  ];

  presPlan.rooms.forEach((rm, idx) => {
    steps.push({
      stepIndex: idx + 1,
      label: rm.name,
      kind: "room-showcase",
      roomId: rm.id,
      durationSec: 5.5,
    });
  });

  steps.push({
    stepIndex: presPlan.rooms.length + 1,
    label: "From Plan to Home — Whole House Cutaway",
    kind: "whole-cutaway",
    durationSec: 7.0,
  });

  steps.push({
    stepIndex: presPlan.rooms.length + 2,
    label: "Interior Walkthrough",
    kind: "walkthrough-outro",
    durationSec: 12.0,
  });

  return steps;
}
