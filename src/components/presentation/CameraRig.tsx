"use client";

import React, { useRef } from "react";
import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { PresentationHousePlan } from "./presentation.types";
import type { PresentationStep } from "./PresentationTimeline";
import { toMeters } from "@/lib/geometry/units";

export function CameraRig({
  presPlan,
  step,
  stepElapsedSec,
  manualOverride,
  onManualInteract,
  walkthroughRoomId,
}: {
  presPlan: PresentationHousePlan;
  step: PresentationStep;
  stepElapsedSec: number;
  manualOverride: boolean;
  onManualInteract: () => void;
  walkthroughRoomId: string | null;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const goalPos = useRef(new THREE.Vector3(12, 24, 12));
  const goalTarget = useRef(new THREE.Vector3(7, 0, 9));

  const unit = presPlan.sourcePlan.metadata.measurementUnit;
  const cxM = toMeters(presPlan.sourcePlan.metadata.plotWidth / 2, unit);
  const czM = toMeters(presPlan.sourcePlan.metadata.plotLength / 2, unit);
  const span = Math.max(
    14,
    toMeters(
      Math.max(
        presPlan.sourcePlan.metadata.plotWidth,
        presPlan.sourcePlan.metadata.plotLength
      ),
      unit
    )
  );

  useFrame(({ clock }, delta) => {
    if (manualOverride) return;

    if (step.kind === "blueprint-extrude") {
      // Begin top-down orthographic-like view, then tilt smoothly to 45 deg isometric
      const tilt = Math.min(1, Math.max(0, (stepElapsedSec - 1.2) / 2.8));
      goalTarget.current.set(cxM, tilt * 1.5, czM);
      goalPos.current.set(
        cxM + tilt * span * 0.85,
        span * (1.55 - tilt * 0.72),
        czM + 0.1 + tilt * span * 0.85
      );
    } else if (step.kind === "room-showcase" && step.roomId) {
      const rm = presPlan.rooms.find((r) => r.id === step.roomId);
      if (rm) {
        const [tx, ty, tz] = rm.cameraTarget;
        const roomSpan = Math.max(
          4.5,
          toMeters(Math.max(rm.dimensions.width, rm.dimensions.length), unit)
        );
        const orbitShift = Math.sin(clock.getElapsedTime() * 0.35) * 0.8;
        goalTarget.current.set(tx, ty, tz);
        goalPos.current.set(
          tx + roomSpan * 0.85 + orbitShift,
          ty + roomSpan * 0.78,
          tz + roomSpan * 0.85
        );
      }
    } else if (step.kind === "whole-cutaway") {
      const orbitA = clock.getElapsedTime() * 0.18;
      goalTarget.current.set(cxM, 2.2, czM);
      goalPos.current.set(
        cxM + Math.cos(orbitA) * span * 1.05,
        span * 0.75,
        czM + Math.sin(orbitA) * span * 1.05
      );
    } else if (step.kind === "walkthrough-outro") {
      const targetRoom =
        presPlan.rooms.find((r) => r.id === walkthroughRoomId) ??
        presPlan.rooms[0];
      if (targetRoom) {
        const [tx, , tz] = targetRoom.cameraTarget;
        const elevM = toMeters(targetRoom.elevation, unit);
        const t = clock.getElapsedTime() * 0.45;
        goalPos.current.set(
          tx + Math.sin(t) * 1.4,
          elevM + 1.65,
          tz + Math.cos(t) * 1.4
        );
        goalTarget.current.set(
          tx - Math.sin(t) * 1.6,
          elevM + 1.5,
          tz - Math.cos(t) * 1.6
        );
      }
    }

    const lerpRate = Math.min(1, delta * 3.2);
    camera.position.lerp(goalPos.current, lerpRate);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(goalTarget.current, lerpRate);
      controlsRef.current.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      onStart={onManualInteract}
    />
  );
}
