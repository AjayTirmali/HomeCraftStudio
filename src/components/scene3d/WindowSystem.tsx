"use client";

import React from "react";
import type { MeasurementUnit, Wall, WindowOpening } from "@/types/architecture";
import { toMeters } from "@/lib/geometry/units";
import { useEditorStore } from "@/store/editorStore";

export function WindowSystem({
  windows,
  walls,
  floorElevations,
  explodedOffsetMap,
  unit,
}: {
  windows: WindowOpening[];
  walls: Wall[];
  floorElevations: Map<string, number>;
  explodedOffsetMap: Map<string, number>;
  unit: MeasurementUnit;
}) {
  const selected = useEditorStore((s) => s.selected);
  const setSelected = useEditorStore((s) => s.setSelected);
  const wallMap = new Map(walls.map((w) => [w.id, w]));

  return (
    <group name="WindowSystem">
      {windows.map((win) => {
        const wall = wallMap.get(win.wallId);
        if (!wall || wall.visible === false) return null;

        const sx = toMeters(wall.start.x, unit);
        const sz = toMeters(wall.start.y, unit);
        const ex = toMeters(wall.end.x, unit);
        const ez = toMeters(wall.end.y, unit);
        const dx = ex - sx;
        const dz = ez - sz;
        const angle = Math.atan2(dz, dx);

        const cx = sx + dx * win.positionAlongWall;
        const cz = sz + dz * win.positionAlongWall;
        const elev =
          (floorElevations.get(win.floorId) ?? 0) +
          (explodedOffsetMap.get(win.floorId) ?? 0);

        const wM = toMeters(win.width, unit);
        const hM = toMeters(win.height, unit);
        const sillM = toMeters(win.sillHeight, unit);
        const frameM = Math.max(0.03, toMeters(win.frameThickness, unit));
        const wallThickM = Math.max(0.08, toMeters(wall.thickness, unit)) + 0.02;
        const isSelected =
          selected?.type === "window" && selected.id === win.id;
        const frameColor = isSelected ? "#00D2FF" : win.frameColor;

        return (
          <group
            key={win.id}
            position={[cx, elev + sillM, cz]}
            rotation={[0, -angle, 0]}
            onClick={(e) => {
              e.stopPropagation();
              setSelected({ type: "window", id: win.id });
            }}
          >
            {/* Outer Frame */}
            <mesh position={[-wM / 2 + frameM / 2, hM / 2, 0]} castShadow>
              <boxGeometry args={[frameM, hM, wallThickM]} />
              <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.3} />
            </mesh>
            <mesh position={[wM / 2 - frameM / 2, hM / 2, 0]} castShadow>
              <boxGeometry args={[frameM, hM, wallThickM]} />
              <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.3} />
            </mesh>
            <mesh position={[0, hM - frameM / 2, 0]} castShadow>
              <boxGeometry args={[wM, frameM, wallThickM]} />
              <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.3} />
            </mesh>
            <mesh position={[0, frameM / 2, 0]} castShadow>
              <boxGeometry args={[wM, frameM, wallThickM + 0.03]} />
              <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.3} />
            </mesh>

            {/* Center Mullion */}
            {win.windowType !== "fixed" && (
              <mesh position={[0, hM / 2, 0]}>
                <boxGeometry args={[frameM * 0.7, hM - frameM * 2, wallThickM * 0.5]} />
                <meshStandardMaterial color={frameColor} roughness={0.4} metalness={0.3} />
              </mesh>
            )}

            {/* Glass Pane */}
            <mesh position={[0, hM / 2, 0]}>
              <boxGeometry args={[wM - frameM * 2, hM - frameM * 2, 0.02]} />
              <meshPhysicalMaterial
                color={win.glassTint}
                transparent
                opacity={win.glassOpacity}
                roughness={0.08}
                metalness={0.1}
                reflectivity={0.9}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
