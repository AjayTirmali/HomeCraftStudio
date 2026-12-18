"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { MeasurementUnit } from "@/types/architecture";
import type { PresentationRoom } from "./presentation.types";
import { calculatePolygonBounds } from "@/lib/geometry/polygon";
import { toMeters } from "@/lib/geometry/units";

export function HologramTransition({
  room,
  unit,
  stepElapsedSec,
}: {
  room: PresentationRoom;
  unit: MeasurementUnit;
  stepElapsedSec: number;
}) {
  const pulseRingRef = useRef<THREE.Mesh | null>(null);
  const wireMatRef = useRef<THREE.MeshBasicMaterial | null>(null);

  const bounds = calculatePolygonBounds(room.polygon2D);
  const cxM = toMeters(bounds.centerX, unit);
  const czM = toMeters(bounds.centerY, unit);
  const elevM = toMeters(room.elevation, unit);
  const wM = Math.max(1, toMeters(bounds.width, unit));
  const lM = Math.max(1, toMeters(bounds.length, unit));
  const hM = Math.max(1, toMeters(room.wallHeight, unit));
  const radius = Math.max(wM, lM) * 0.68;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (pulseRingRef.current) {
      const s = 0.8 + ((t * 0.7) % 1) * 0.6;
      pulseRingRef.current.scale.set(s, s, 1);
      const mat = pulseRingRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, 0.75 * (1 - ((t * 0.7) % 1)));
    }
    if (wireMatRef.current) {
      // 1.5s hologram-to-solid transition fade
      const fade = Math.max(0.08, 1 - Math.min(1, stepElapsedSec / 1.5) * 0.82);
      wireMatRef.current.opacity = fade;
    }
  });

  return (
    <group position={[cxM, elevM, czM]}>
      {/* Radial Floor Scan Pulse */}
      <mesh
        ref={pulseRingRef}
        position={[0, 0.03, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[radius * 0.65, radius * 0.78, 48]} />
        <meshBasicMaterial
          color="#00D2FF"
          transparent
          opacity={0.65}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Static Cyan Perimeter Ring */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius * 0.58, radius * 0.6, 48]} />
        <meshBasicMaterial
          color="#3B82F6"
          transparent
          opacity={0.45}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Hologram Wireframe Box fading out over 1.5s */}
      <mesh position={[0, hM / 2, 0]}>
        <boxGeometry args={[wM + 0.08, hM + 0.08, lM + 0.08]} />
        <meshBasicMaterial
          ref={wireMatRef}
          color="#00D2FF"
          wireframe
          transparent
          opacity={0.85}
        />
      </mesh>
    </group>
  );
}
