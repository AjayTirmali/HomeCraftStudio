"use client";

import React, { useMemo } from "react";
import * as THREE from "three";
import earcut from "earcut";
import type { Floor, MeasurementUnit, Room } from "@/types/architecture";
import { toMeters } from "@/lib/geometry/units";
import { calculatePolygonBounds } from "@/lib/geometry/polygon";
import { getMaterialById } from "@/features/materials/materialLibrary";
import { getProceduralTexture } from "@/features/materials/proceduralTextures";
import { useEditorStore } from "@/store/editorStore";

function buildPolygonFloorGeometry(
  polygon2D: Room["polygon2D"],
  unit: MeasurementUnit,
  thicknessM: number
): THREE.BufferGeometry {
  if (polygon2D.length < 3) return new THREE.BufferGeometry();

  const coords: number[] = [];
  for (const pt of polygon2D) {
    coords.push(toMeters(pt.x, unit), toMeters(pt.y, unit));
  }
  const indices = earcut(coords);

  const positions: number[] = [];
  const uvs: number[] = [];
  const finalIndices: number[] = [];

  // Top face vertices
  for (let i = 0; i < polygon2D.length; i++) {
    const x = coords[i * 2];
    const z = coords[i * 2 + 1];
    positions.push(x, 0, z);
    uvs.push(x * 0.5, z * 0.5);
  }
  // Bottom face vertices
  for (let i = 0; i < polygon2D.length; i++) {
    const x = coords[i * 2];
    const z = coords[i * 2 + 1];
    positions.push(x, -thicknessM, z);
    uvs.push(x * 0.5, z * 0.5);
  }

  // Top triangles (flip winding so normal points +Y)
  for (let i = 0; i < indices.length; i += 3) {
    finalIndices.push(indices[i], indices[i + 2], indices[i + 1]);
  }
  // Bottom triangles
  const n = polygon2D.length;
  for (let i = 0; i < indices.length; i += 3) {
    finalIndices.push(n + indices[i], n + indices[i + 1], n + indices[i + 2]);
  }
  // Side perimeter quads
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    finalIndices.push(i, next, n + next);
    finalIndices.push(i, n + next, n + i);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(finalIndices);
  geo.computeVertexNormals();
  return geo;
}

function RoomFloorAndCeiling({
  room,
  elevationM,
  slabThicknessM,
  unit,
  showCeilings,
  showLighting,
  quality,
  isSelected,
  dimmed,
  onSelect,
}: {
  room: Room;
  elevationM: number;
  slabThicknessM: number;
  unit: MeasurementUnit;
  showCeilings: boolean;
  showLighting: boolean;
  quality: "low" | "balanced" | "high";
  isSelected: boolean;
  dimmed: boolean;
  onSelect: (id: string) => void;
}) {
  const floorGeo = useMemo(
    () => buildPolygonFloorGeometry(room.polygon2D, unit, slabThicknessM),
    [room.polygon2D, slabThicknessM, unit]
  );

  const ceilingGeo = useMemo(
    () => buildPolygonFloorGeometry(room.polygon2D, unit, 0.08),
    [room.polygon2D, unit]
  );

  const floorMat = getMaterialById(room.floorMaterialId);
  const floorTex = useMemo(
    () => getProceduralTexture(room.floorMaterialId, floorMat.color, quality),
    [floorMat.color, quality, room.floorMaterialId]
  );

  const ceilMat = getMaterialById(room.ceilingMaterialId);
  const ceilTex = useMemo(
    () => getProceduralTexture(room.ceilingMaterialId, ceilMat.color, quality),
    [ceilMat.color, quality, room.ceilingMaterialId]
  );

  const bounds = useMemo(
    () => calculatePolygonBounds(room.polygon2D),
    [room.polygon2D]
  );
  const cxM = toMeters(bounds.centerX, unit);
  const czM = toMeters(bounds.centerY, unit);
  const wallHeightM = toMeters(room.wallHeight, unit);

  return (
    <group position={[0, elevationM, 0]}>
      {/* Floor Slab */}
      <mesh
        geometry={floorGeo}
        receiveShadow={quality !== "low"}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(room.id);
        }}
      >
        <meshStandardMaterial
          color={isSelected ? "#BAE6FD" : floorMat.color}
          map={floorTex ?? undefined}
          roughness={floorMat.roughness}
          metalness={floorMat.metalness}
          transparent={dimmed}
          opacity={dimmed ? 0.25 : 1}
        />
      </mesh>

      {/* Ceiling & Fixtures */}
      {showCeilings && room.type !== "balcony" && (
        <group position={[0, wallHeightM, 0]}>
          <mesh geometry={ceilingGeo} receiveShadow={quality === "high"}>
            <meshStandardMaterial
              color={ceilMat.color}
              map={ceilTex ?? undefined}
              roughness={ceilMat.roughness}
              metalness={ceilMat.metalness}
              transparent={dimmed}
              opacity={dimmed ? 0.2 : 1}
            />
          </mesh>
          {room.falseCeiling && (
            <mesh
              position={[cxM, -0.09, czM]}
              receiveShadow={quality === "high"}
            >
              <boxGeometry
                args={[
                  Math.max(0.5, toMeters(bounds.width, unit) * 0.78),
                  0.06,
                  Math.max(0.5, toMeters(bounds.length, unit) * 0.78),
                ]}
              />
              <meshStandardMaterial color="#F8FAFC" roughness={0.88} />
            </mesh>
          )}
        </group>
      )}

      {/* Lighting & Fixtures */}
      {showLighting && room.type !== "balcony" && room.ceilingFixture !== "none" && (
        <group position={[cxM, wallHeightM - 0.14, czM]}>
          {room.ceilingFixture === "chandelier" && (
            <group>
              <mesh position={[0, -0.05, 0]}>
                <cylinderGeometry args={[0.03, 0.03, 0.25, 10]} />
                <meshStandardMaterial color="#D4AF37" metalness={0.8} roughness={0.2} />
              </mesh>
              <mesh position={[0, -0.2, 0]}>
                <torusGeometry args={[0.32, 0.03, 8, 24]} />
                <meshStandardMaterial
                  color="#FEF08A"
                  emissive="#FDE047"
                  emissiveIntensity={0.8}
                />
              </mesh>
            </group>
          )}
          {room.ceilingFixture === "fan" && (
            <group>
              <mesh>
                <cylinderGeometry args={[0.12, 0.12, 0.1, 12]} />
                <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.3} />
              </mesh>
              {[0, 120, 240].map((deg) => (
                <mesh
                  key={deg}
                  rotation={[0, (deg * Math.PI) / 180, 0]}
                  position={[0, -0.03, 0]}
                >
                  <boxGeometry args={[1.1, 0.02, 0.14]} />
                  <meshStandardMaterial color="#8C5A32" roughness={0.5} />
                </mesh>
              ))}
            </group>
          )}
          {(room.ceilingFixture === "recessed" || room.ceilingFixture === "pendant") && (
            <mesh>
              <cylinderGeometry args={[0.12, 0.15, 0.06, 16]} />
              <meshStandardMaterial
                color="#FEF9C3"
                emissive="#FDE68A"
                emissiveIntensity={0.9}
              />
            </mesh>
          )}
          {quality !== "low" && (
            <pointLight
              position={[0, -0.3, 0]}
              color="#FFF3D6"
              intensity={room.lightingIntensity * 3.5}
              distance={Math.max(5, toMeters(Math.max(bounds.width, bounds.length), unit) * 1.4)}
              decay={2}
            />
          )}
        </group>
      )}
    </group>
  );
}

export function FloorSystem({
  floors,
  unit,
  explodedOffsetMap,
}: {
  floors: Floor[];
  unit: MeasurementUnit;
  explodedOffsetMap: Map<string, number>;
}) {
  const selected = useEditorStore((s) => s.selected);
  const setSelected = useEditorStore((s) => s.setSelected);
  const showCeilings = useEditorStore((s) => s.showCeilings);
  const showLighting = useEditorStore((s) => s.showLighting);
  const isolatedRoomId = useEditorStore((s) => s.isolatedRoomId);
  const quality = useEditorStore((s) => s.qualityProfile);

  return (
    <group name="FloorSystem">
      {floors.map((floor) => {
        if (!floor.visible) return null;
        const elevM =
          toMeters(floor.elevation, unit) +
          (explodedOffsetMap.get(floor.id) ?? 0);
        const slabM = toMeters(floor.floorThickness, unit);

        return (
          <group key={floor.id}>
            {floor.rooms.map((room) => {
              if (room.visible === false) return null;
              const dimmed =
                Boolean(isolatedRoomId) && room.id !== isolatedRoomId;
              return (
                <RoomFloorAndCeiling
                  key={room.id}
                  room={room}
                  elevationM={elevM}
                  slabThicknessM={slabM}
                  unit={unit}
                  showCeilings={showCeilings}
                  showLighting={showLighting}
                  quality={quality}
                  isSelected={
                    selected?.type === "room" && selected.id === room.id
                  }
                  dimmed={dimmed}
                  onSelect={(id) => setSelected({ type: "room", id })}
                />
              );
            })}
          </group>
        );
      })}
    </group>
  );
}
