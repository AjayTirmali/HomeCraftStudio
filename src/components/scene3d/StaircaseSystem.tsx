"use client";

import React from "react";
import type { Column, MeasurementUnit, Staircase } from "@/types/architecture";
import { toMeters } from "@/lib/geometry/units";
import { useEditorStore } from "@/store/editorStore";

function StaircaseMesh({
  stair,
  elevM,
  unit,
  isSelected,
  onSelect,
}: {
  stair: Staircase;
  elevM: number;
  unit: MeasurementUnit;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const xM = toMeters(stair.x, unit);
  const zM = toMeters(stair.y, unit);
  const wM = toMeters(stair.width, unit);
  const riseM = toMeters(stair.totalRise, unit);
  const runM = toMeters(stair.totalRun, unit);
  const railH = toMeters(stair.handrailHeight, unit);
  const steps = Math.max(3, stair.steps);
  const riserM = riseM / steps;
  const treadM = runM / steps;
  const color = isSelected ? "#38BDF8" : stair.color || "#A47148";

  const railColor =
    stair.railingType === "wood"
      ? "#6B4423"
      : stair.railingType === "metal"
      ? "#334155"
      : "#BAE6FD";

  return (
    <group
      position={[xM, elevM, zM]}
      rotation={[0, (-stair.rotation * Math.PI) / 180, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {stair.type === "spiral" && (
        <group>
          {/* Central Pole */}
          <mesh position={[0, riseM / 2, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.12, riseM, 16]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
          </mesh>
          {Array.from({ length: steps }).map((_, i) => {
            const angle = (i / steps) * Math.PI * 2;
            const y = (i + 0.5) * riserM;
            const r = Math.max(0.6, wM * 0.55);
            return (
              <group key={i} position={[0, y, 0]} rotation={[0, -angle, 0]}>
                <mesh position={[r / 2, 0, 0]} castShadow receiveShadow>
                  <boxGeometry args={[r, 0.06, 0.28]} />
                  <meshStandardMaterial color={color} roughness={0.5} />
                </mesh>
                {stair.railingType !== "none" && (
                  <mesh position={[r - 0.04, railH / 2, 0]}>
                    <cylinderGeometry args={[0.018, 0.018, railH, 8]} />
                    <meshStandardMaterial color="#475569" metalness={0.6} />
                  </mesh>
                )}
              </group>
            );
          })}
        </group>
      )}

      {stair.type === "straight" && (
        <group>
          {Array.from({ length: steps }).map((_, i) => {
            const y = (i + 0.5) * riserM;
            const z = runM / 2 - (i + 0.5) * treadM;
            return (
              <mesh key={i} position={[0, y / 2 + i * riserM * 0.5, z]} castShadow receiveShadow>
                <boxGeometry args={[wM, riserM * (i + 1) * 0 + riserM + 0.06, treadM + 0.02]} />
                <meshStandardMaterial color={color} roughness={0.5} />
              </mesh>
            );
          })}
          {/* Side Stringers */}
          <mesh
            position={[-wM / 2 - 0.03, riseM / 2, 0]}
            rotation={[Math.atan2(riseM, runM), 0, 0]}
            castShadow
          >
            <boxGeometry args={[0.06, 0.2, Math.hypot(riseM, runM)]} />
            <meshStandardMaterial color="#334155" roughness={0.6} />
          </mesh>
          <mesh
            position={[wM / 2 + 0.03, riseM / 2, 0]}
            rotation={[Math.atan2(riseM, runM), 0, 0]}
            castShadow
          >
            <boxGeometry args={[0.06, 0.2, Math.hypot(riseM, runM)]} />
            <meshStandardMaterial color="#334155" roughness={0.6} />
          </mesh>
          {stair.railingType !== "none" && (
            <>
              <mesh
                position={[-wM / 2, riseM / 2 + railH / 2, 0]}
                rotation={[Math.atan2(riseM, runM), 0, 0]}
              >
                <boxGeometry
                  args={[0.04, stair.railingType === "glass" ? railH : 0.05, Math.hypot(riseM, runM)]}
                />
                <meshPhysicalMaterial
                  color={railColor}
                  transparent={stair.railingType === "glass"}
                  opacity={stair.railingType === "glass" ? 0.35 : 1}
                  roughness={0.2}
                />
              </mesh>
              <mesh
                position={[wM / 2, riseM / 2 + railH / 2, 0]}
                rotation={[Math.atan2(riseM, runM), 0, 0]}
              >
                <boxGeometry
                  args={[0.04, stair.railingType === "glass" ? railH : 0.05, Math.hypot(riseM, runM)]}
                />
                <meshPhysicalMaterial
                  color={railColor}
                  transparent={stair.railingType === "glass"}
                  opacity={stair.railingType === "glass" ? 0.35 : 1}
                  roughness={0.2}
                />
              </mesh>
            </>
          )}
        </group>
      )}

      {(stair.type === "l-shaped" || stair.type === "u-shaped") && (
        <group>
          {/* Flight 1 (half steps) */}
          {Array.from({ length: Math.floor(steps / 2) }).map((_, i) => {
            const half = Math.floor(steps / 2);
            const subRun = runM * 0.55;
            const subTread = subRun / half;
            const y = (i + 0.5) * riserM;
            const z = subRun / 2 - (i + 0.5) * subTread + 0.3;
            return (
              <mesh key={`f1-${i}`} position={[0, y, z]} castShadow receiveShadow>
                <boxGeometry args={[wM, riserM, subTread + 0.03]} />
                <meshStandardMaterial color={color} roughness={0.5} />
              </mesh>
            );
          })}
          {/* Landing */}
          <mesh
            position={[
              0,
              Math.floor(steps / 2) * riserM,
              -runM * 0.25 - wM * 0.4,
            ]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[wM * 1.05, 0.14, wM]} />
            <meshStandardMaterial color={color} roughness={0.5} />
          </mesh>
          {/* Flight 2 */}
          {Array.from({ length: steps - Math.floor(steps / 2) }).map((_, i) => {
            const half = Math.floor(steps / 2);
            const rem = steps - half;
            const subRun = runM * 0.55;
            const subTread = subRun / rem;
            const y = (half + i + 0.5) * riserM;
            if (stair.type === "l-shaped") {
              const x = wM * 0.6 + (i + 0.5) * subTread;
              return (
                <mesh
                  key={`f2-${i}`}
                  position={[x, y, -runM * 0.25 - wM * 0.4]}
                  castShadow
                  receiveShadow
                >
                  <boxGeometry args={[subTread + 0.03, riserM, wM]} />
                  <meshStandardMaterial color={color} roughness={0.5} />
                </mesh>
              );
            }
            // U-shaped return flight
            const z = -runM * 0.25 + (i + 0.5) * subTread + 0.3;
            return (
              <mesh key={`f2-${i}`} position={[wM * 1.1, y, z]} castShadow receiveShadow>
                <boxGeometry args={[wM, riserM, subTread + 0.03]} />
                <meshStandardMaterial color={color} roughness={0.5} />
              </mesh>
            );
          })}
        </group>
      )}
    </group>
  );
}

export function StaircaseSystem({
  staircases,
  columns,
  floorElevations,
  explodedOffsetMap,
  unit,
}: {
  staircases: Staircase[];
  columns: Column[];
  floorElevations: Map<string, number>;
  explodedOffsetMap: Map<string, number>;
  unit: MeasurementUnit;
}) {
  const selected = useEditorStore((s) => s.selected);
  const setSelected = useEditorStore((s) => s.setSelected);

  return (
    <group name="StaircaseAndColumnSystem">
      {staircases.map((st) => {
        const elev =
          (floorElevations.get(st.floorId) ?? 0) +
          (explodedOffsetMap.get(st.floorId) ?? 0);
        return (
          <StaircaseMesh
            key={st.id}
            stair={st}
            elevM={elev}
            unit={unit}
            isSelected={selected?.type === "staircase" && selected.id === st.id}
            onSelect={() => setSelected({ type: "staircase", id: st.id })}
          />
        );
      })}

      {columns.map((col) => {
        const elev =
          (floorElevations.get(col.floorId) ?? 0) +
          (explodedOffsetMap.get(col.floorId) ?? 0);
        const hM = toMeters(col.height, unit);
        const wM = toMeters(col.width, unit);
        const dM = toMeters(col.depth, unit);
        const isSelected =
          selected?.type === "column" && selected.id === col.id;
        return (
          <mesh
            key={col.id}
            position={[toMeters(col.x, unit), elev + hM / 2, toMeters(col.y, unit)]}
            castShadow
            receiveShadow
            onClick={(e) => {
              e.stopPropagation();
              setSelected({ type: "column", id: col.id });
            }}
          >
            {col.shape === "circular" ? (
              <cylinderGeometry args={[wM / 2, wM / 2, hM, 20]} />
            ) : (
              <boxGeometry args={[wM, hM, dM]} />
            )}
            <meshStandardMaterial
              color={isSelected ? "#00D2FF" : col.color || "#94A3B8"}
              roughness={0.75}
            />
          </mesh>
        );
      })}
    </group>
  );
}
