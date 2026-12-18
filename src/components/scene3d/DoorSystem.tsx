"use client";

import React from "react";
import type { Door, MeasurementUnit, Wall } from "@/types/architecture";
import { toMeters } from "@/lib/geometry/units";
import { useEditorStore } from "@/store/editorStore";

export function DoorSystem({
  doors,
  walls,
  floorElevations,
  explodedOffsetMap,
  unit,
}: {
  doors: Door[];
  walls: Wall[];
  floorElevations: Map<string, number>;
  explodedOffsetMap: Map<string, number>;
  unit: MeasurementUnit;
}) {
  const selected = useEditorStore((s) => s.selected);
  const setSelected = useEditorStore((s) => s.setSelected);
  const wallMap = new Map(walls.map((w) => [w.id, w]));

  return (
    <group name="DoorSystem">
      {doors.map((door) => {
        const wall = wallMap.get(door.wallId);
        if (!wall || wall.visible === false) return null;

        const sx = toMeters(wall.start.x, unit);
        const sz = toMeters(wall.start.y, unit);
        const ex = toMeters(wall.end.x, unit);
        const ez = toMeters(wall.end.y, unit);
        const dx = ex - sx;
        const dz = ez - sz;
        const angle = Math.atan2(dz, dx);

        const cx = sx + dx * door.positionAlongWall;
        const cz = sz + dz * door.positionAlongWall;
        const elev =
          (floorElevations.get(door.floorId) ?? 0) +
          (explodedOffsetMap.get(door.floorId) ?? 0);

        const wM = toMeters(door.width, unit);
        const hM = toMeters(door.height, unit);
        const sillM = toMeters(door.sillHeight, unit);
        const frameM = Math.max(0.03, toMeters(door.frameThickness, unit));
        const wallThickM = Math.max(0.08, toMeters(wall.thickness, unit)) + 0.02;
        const isSelected = selected?.type === "door" && selected.id === door.id;
        const frameColor = isSelected ? "#00D2FF" : "#334155";

        const openDeg = door.openAngle ?? 35;
        const openRad =
          door.doorType === "hinged"
            ? ((door.swingInward ? 1 : -1) *
                (door.swingDirection === "left" ? -1 : 1) *
                openDeg *
                Math.PI) /
              180
            : 0;

        return (
          <group
            key={door.id}
            position={[cx, elev + sillM, cz]}
            rotation={[0, -angle, 0]}
            onClick={(e) => {
              e.stopPropagation();
              setSelected({ type: "door", id: door.id });
            }}
          >
            {/* Left & Right Jambs + Top Header Frame */}
            <mesh position={[-wM / 2 + frameM / 2, hM / 2, 0]} castShadow>
              <boxGeometry args={[frameM, hM, wallThickM]} />
              <meshStandardMaterial color={frameColor} roughness={0.5} />
            </mesh>
            <mesh position={[wM / 2 - frameM / 2, hM / 2, 0]} castShadow>
              <boxGeometry args={[frameM, hM, wallThickM]} />
              <meshStandardMaterial color={frameColor} roughness={0.5} />
            </mesh>
            <mesh position={[0, hM - frameM / 2, 0]} castShadow>
              <boxGeometry args={[wM, frameM, wallThickM]} />
              <meshStandardMaterial color={frameColor} roughness={0.5} />
            </mesh>

            {/* Door Leaf */}
            {door.doorType === "hinged" && (
              <group
                position={[
                  door.swingDirection === "left"
                    ? -wM / 2 + frameM
                    : wM / 2 - frameM,
                  0,
                  0,
                ]}
                rotation={[0, openRad, 0]}
              >
                <mesh
                  position={[
                    door.swingDirection === "left"
                      ? (wM - frameM * 2) / 2
                      : -(wM - frameM * 2) / 2,
                    (hM - frameM) / 2,
                    0,
                  ]}
                  castShadow
                >
                  <boxGeometry args={[wM - frameM * 2, hM - frameM, 0.045]} />
                  <meshStandardMaterial
                    color={isSelected ? "#38BDF8" : door.color}
                    roughness={0.45}
                  />
                </mesh>
                {/* Handle */}
                <mesh
                  position={[
                    door.swingDirection === "left"
                      ? wM - frameM * 2 - 0.1
                      : -(wM - frameM * 2 - 0.1),
                    hM * 0.46,
                    0.04,
                  ]}
                >
                  <boxGeometry args={[0.04, 0.14, 0.04]} />
                  <meshStandardMaterial color="#D4AF37" metalness={0.85} roughness={0.2} />
                </mesh>
              </group>
            )}

            {door.doorType === "double" && (
              <group>
                <mesh
                  position={[-(wM - frameM * 2) * 0.25, (hM - frameM) / 2, 0]}
                  castShadow
                >
                  <boxGeometry
                    args={[(wM - frameM * 2) * 0.49, hM - frameM, 0.045]}
                  />
                  <meshStandardMaterial color={door.color} roughness={0.45} />
                </mesh>
                <mesh
                  position={[(wM - frameM * 2) * 0.25, (hM - frameM) / 2, 0]}
                  castShadow
                >
                  <boxGeometry
                    args={[(wM - frameM * 2) * 0.49, hM - frameM, 0.045]}
                  />
                  <meshStandardMaterial color={door.color} roughness={0.45} />
                </mesh>
              </group>
            )}

            {door.doorType === "sliding" && (
              <group>
                <mesh
                  position={[-(wM - frameM * 2) * 0.22, (hM - frameM) / 2, -0.025]}
                >
                  <boxGeometry
                    args={[(wM - frameM * 2) * 0.54, hM - frameM, 0.03]}
                  />
                  <meshStandardMaterial
                    color="#BAE6FD"
                    transparent
                    opacity={0.4}
                    roughness={0.1}
                    metalness={0.2}
                  />
                </mesh>
                <mesh
                  position={[(wM - frameM * 2) * 0.22, (hM - frameM) / 2, 0.025]}
                >
                  <boxGeometry
                    args={[(wM - frameM * 2) * 0.54, hM - frameM, 0.03]}
                  />
                  <meshStandardMaterial
                    color="#BAE6FD"
                    transparent
                    opacity={0.4}
                    roughness={0.1}
                    metalness={0.2}
                  />
                </mesh>
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
}
