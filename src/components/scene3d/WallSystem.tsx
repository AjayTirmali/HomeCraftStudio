"use client";

import React, { useMemo } from "react";
import * as THREE from "three";
import type {
  Door,
  MeasurementUnit,
  Wall,
  WindowOpening,
} from "@/types/architecture";
import { toMeters } from "@/lib/geometry/units";
import { getMaterialById } from "@/features/materials/materialLibrary";
import { getProceduralTexture } from "@/features/materials/proceduralTextures";
import { useEditorStore } from "@/store/editorStore";

interface OpeningInterval {
  id: string;
  startDist: number;
  endDist: number;
  sillY: number;
  topY: number;
}

interface WallPiece {
  key: string;
  cx: number;
  cy: number;
  cz: number;
  width: number;
  height: number;
  depth: number;
}

function computeWallPieces(
  wallLengthM: number,
  wallHeightM: number,
  thicknessM: number,
  openings: OpeningInterval[]
): WallPiece[] {
  if (wallLengthM <= 0.02 || wallHeightM <= 0.02) return [];

  const sorted = [...openings]
    .map((o) => ({
      ...o,
      startDist: Math.max(0.02, o.startDist),
      endDist: Math.min(wallLengthM - 0.02, o.endDist),
    }))
    .filter((o) => o.endDist > o.startDist + 0.02)
    .sort((a, b) => a.startDist - b.startDist);

  if (sorted.length === 0) {
    return [
      {
        key: "full",
        cx: 0,
        cy: wallHeightM / 2,
        cz: 0,
        width: wallLengthM,
        height: wallHeightM,
        depth: thicknessM,
      },
    ];
  }

  const pieces: WallPiece[] = [];
  let cursor = 0;

  for (const op of sorted) {
    // Solid pier before opening
    if (op.startDist > cursor + 0.01) {
      const segW = op.startDist - cursor;
      pieces.push({
        key: `pier-${op.id}-${cursor.toFixed(2)}`,
        cx: cursor + segW / 2 - wallLengthM / 2,
        cy: wallHeightM / 2,
        cz: 0,
        width: segW,
        height: wallHeightM,
        depth: thicknessM,
      });
    }

    const opW = op.endDist - op.startDist;
    const opCenterX = op.startDist + opW / 2 - wallLengthM / 2;

    // Sill below opening (for windows)
    if (op.sillY > 0.02) {
      const sillH = Math.min(op.sillY, wallHeightM);
      pieces.push({
        key: `sill-${op.id}`,
        cx: opCenterX,
        cy: sillH / 2,
        cz: 0,
        width: opW,
        height: sillH,
        depth: thicknessM,
      });
    }

    // Header above opening
    const topClamp = Math.min(op.topY, wallHeightM);
    if (wallHeightM - topClamp > 0.02) {
      const headH = wallHeightM - topClamp;
      pieces.push({
        key: `head-${op.id}`,
        cx: opCenterX,
        cy: topClamp + headH / 2,
        cz: 0,
        width: opW,
        height: headH,
        depth: thicknessM,
      });
    }

    cursor = Math.max(cursor, op.endDist);
  }

  // Trailing solid pier
  if (wallLengthM - cursor > 0.01) {
    const segW = wallLengthM - cursor;
    pieces.push({
      key: `tail-${cursor.toFixed(2)}`,
      cx: cursor + segW / 2 - wallLengthM / 2,
      cy: wallHeightM / 2,
      cz: 0,
      width: segW,
      height: wallHeightM,
      depth: thicknessM,
    });
  }

  return pieces;
}

interface WallMeshProps {
  wall: Wall;
  elevationM: number;
  unit: MeasurementUnit;
  doors: Door[];
  windows: WindowOpening[];
  isSelected: boolean;
  dimmed: boolean;
  cutawayHeightM?: number;
  quality: "low" | "balanced" | "high";
  onSelect: (id: string) => void;
}

function WallMesh({
  wall,
  elevationM,
  unit,
  doors,
  windows,
  isSelected,
  dimmed,
  cutawayHeightM,
  quality,
  onSelect,
}: WallMeshProps) {
  const sx = toMeters(wall.start.x, unit);
  const sz = toMeters(wall.start.y, unit);
  const ex = toMeters(wall.end.x, unit);
  const ez = toMeters(wall.end.y, unit);

  const dx = ex - sx;
  const dz = ez - sz;
  const lengthM = Math.hypot(dx, dz);
  const angle = Math.atan2(dz, dx);

  const rawHeightM = toMeters(wall.height, unit);
  const heightM =
    cutawayHeightM !== undefined
      ? Math.max(0.15, Math.min(rawHeightM, cutawayHeightM))
      : rawHeightM;
  const thicknessM = Math.max(0.06, toMeters(wall.thickness, unit));

  const openings = useMemo<OpeningInterval[]>(() => {
    const list: OpeningInterval[] = [];
    for (const d of doors) {
      const center = d.positionAlongWall * lengthM;
      const hw = toMeters(d.width, unit) / 2;
      list.push({
        id: d.id,
        startDist: center - hw,
        endDist: center + hw,
        sillY: toMeters(d.sillHeight, unit),
        topY: toMeters(d.sillHeight + d.height, unit),
      });
    }
    for (const w of windows) {
      const center = w.positionAlongWall * lengthM;
      const hw = toMeters(w.width, unit) / 2;
      list.push({
        id: w.id,
        startDist: center - hw,
        endDist: center + hw,
        sillY: toMeters(w.sillHeight, unit),
        topY: toMeters(w.sillHeight + w.height, unit),
      });
    }
    return list;
  }, [doors, lengthM, unit, windows]);

  const pieces = useMemo(
    () => computeWallPieces(lengthM, heightM, thicknessM, openings),
    [heightM, lengthM, openings, thicknessM]
  );

  const matDef = getMaterialById(wall.materialId);
  const baseColor = wall.interiorColor || matDef.color;
  const tex = useMemo(
    () => getProceduralTexture(wall.materialId, baseColor, quality),
    [baseColor, quality, wall.materialId]
  );

  if (lengthM < 0.05) return null;

  return (
    <group
      position={[(sx + ex) / 2, elevationM, (sz + ez) / 2]}
      rotation={[0, -angle, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(wall.id);
      }}
    >
      {pieces.map((p) => (
        <mesh
          key={p.key}
          position={[p.cx, p.cy, p.cz]}
          castShadow={quality !== "low"}
          receiveShadow={quality !== "low"}
        >
          <boxGeometry args={[p.width, p.height, p.depth]} />
          <meshStandardMaterial
            color={isSelected ? "#38BDF8" : baseColor}
            map={tex ?? undefined}
            roughness={matDef.roughness}
            metalness={matDef.metalness}
            transparent={dimmed}
            opacity={dimmed ? 0.25 : 1}
            emissive={isSelected ? new THREE.Color("#00D2FF") : new THREE.Color("#000000")}
            emissiveIntensity={isSelected ? 0.25 : 0}
          />
        </mesh>
      ))}
    </group>
  );
}

export function WallSystem({
  walls,
  doors,
  windows,
  floorElevations,
  unit,
  explodedOffsetMap,
  cutawayHeightM,
}: {
  walls: Wall[];
  doors: Door[];
  windows: WindowOpening[];
  floorElevations: Map<string, number>;
  unit: MeasurementUnit;
  explodedOffsetMap: Map<string, number>;
  cutawayHeightM?: number;
}) {
  const selected = useEditorStore((s) => s.selected);
  const setSelected = useEditorStore((s) => s.setSelected);
  const isolatedRoomId = useEditorStore((s) => s.isolatedRoomId);
  const quality = useEditorStore((s) => s.qualityProfile);

  return (
    <group name="WallSystem">
      {walls.map((wall) => {
        if (wall.visible === false) return null;
        const elev =
          (floorElevations.get(wall.floorId) ?? 0) +
          (explodedOffsetMap.get(wall.floorId) ?? 0);
        const wallDoors = doors.filter((d) => d.wallId === wall.id);
        const wallWindows = windows.filter((w) => w.wallId === wall.id);
        const dimmed =
          Boolean(isolatedRoomId) && wall.roomId !== isolatedRoomId;

        return (
          <WallMesh
            key={wall.id}
            wall={wall}
            elevationM={elev}
            unit={unit}
            doors={wallDoors}
            windows={wallWindows}
            isSelected={selected?.type === "wall" && selected.id === wall.id}
            dimmed={dimmed}
            cutawayHeightM={cutawayHeightM}
            quality={quality}
            onSelect={(id) => setSelected({ type: "wall", id })}
          />
        );
      })}
    </group>
  );
}
