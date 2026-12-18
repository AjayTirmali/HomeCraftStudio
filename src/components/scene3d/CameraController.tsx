"use client";

import React, { useEffect, useRef } from "react";
import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { HousePlan } from "@/types/architecture";
import { toMeters } from "@/lib/geometry/units";
import { calculatePolygonBounds } from "@/lib/geometry/polygon";
import { useEditorStore } from "@/store/editorStore";

export function CameraController({ plan }: { plan: HousePlan }) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();
  const cameraPreset = useEditorStore((s) => s.cameraPreset);
  const cameraPresetTick = useEditorStore((s) => s.cameraPresetTick);
  const focusRoomTick = useEditorStore((s) => s.focusRoomTick);
  const selected = useEditorStore((s) => s.selected);

  const animGoal = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    active: boolean;
  }>({
    pos: new THREE.Vector3(18, 16, 18),
    target: new THREE.Vector3(7, 1.5, 9),
    active: false,
  });

  const unit = plan.metadata.measurementUnit;
  const cx = toMeters(plan.metadata.plotWidth / 2, unit);
  const cz = toMeters(plan.metadata.plotLength / 2, unit);
  const span = Math.max(
    12,
    toMeters(Math.max(plan.metadata.plotWidth, plan.metadata.plotLength), unit)
  );

  // Trigger camera preset transitions
  useEffect(() => {
    const target = new THREE.Vector3(cx, 1.8, cz);
    let pos = new THREE.Vector3(cx + span * 0.9, span * 0.75, cz + span * 0.9);

    if (cameraPreset === "top") {
      pos = new THREE.Vector3(cx, span * 1.45, cz + 0.01);
    } else if (cameraPreset === "front") {
      pos = new THREE.Vector3(cx, span * 0.35, cz - span * 1.15);
    } else if (cameraPreset === "rear") {
      pos = new THREE.Vector3(cx, span * 0.35, cz + span * 1.15);
    } else if (cameraPreset === "left") {
      pos = new THREE.Vector3(cx - span * 1.15, span * 0.35, cz);
    } else if (cameraPreset === "right") {
      pos = new THREE.Vector3(cx + span * 1.15, span * 0.35, cz);
    }

    animGoal.current = { pos, target, active: true };
  }, [cameraPreset, cameraPresetTick, cx, cz, span]);

  // Room focus transition
  useEffect(() => {
    if (focusRoomTick === 0 || selected?.type !== "room") return;
    for (const fl of plan.floors) {
      const rm = fl.rooms.find((r) => r.id === selected.id);
      if (rm) {
        const b = calculatePolygonBounds(rm.polygon2D);
        const rx = toMeters(b.centerX, unit);
        const rz = toMeters(b.centerY, unit);
        const ry = toMeters(fl.elevation + rm.wallHeight * 0.4, unit);
        const roomSpan = Math.max(
          4.5,
          toMeters(Math.max(b.width, b.length), unit)
        );
        animGoal.current = {
          target: new THREE.Vector3(rx, ry, rz),
          pos: new THREE.Vector3(
            rx + roomSpan * 0.9,
            ry + roomSpan * 0.85,
            rz + roomSpan * 0.9
          ),
          active: true,
        };
        break;
      }
    }
  }, [focusRoomTick, plan.floors, selected, unit]);

  useFrame((_, delta) => {
    if (!animGoal.current.active || !controlsRef.current) return;
    const t = Math.min(1, delta * 5.5);
    camera.position.lerp(animGoal.current.pos, t);
    controlsRef.current.target.lerp(animGoal.current.target, t);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(animGoal.current.pos) < 0.08 &&
      controlsRef.current.target.distanceTo(animGoal.current.target) < 0.08
    ) {
      animGoal.current.active = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      maxPolarAngle={Math.PI / 2 - 0.02}
      minDistance={1.5}
      maxDistance={span * 3.5}
      onStart={() => {
        animGoal.current.active = false;
      }}
    />
  );
}
