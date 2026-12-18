"use client";

import React, { useMemo } from "react";
import type { HousePlan } from "@/types/architecture";
import { toMeters } from "@/lib/geometry/units";
import { calculatePolygonBounds } from "@/lib/geometry/polygon";
import { getMaterialById } from "@/features/materials/materialLibrary";
import { getProceduralTexture } from "@/features/materials/proceduralTextures";
import { useEditorStore } from "@/store/editorStore";

export function ExteriorSystem({ plan }: { plan: HousePlan }) {
  const showExterior = useEditorStore((s) => s.showExterior);
  const quality = useEditorStore((s) => s.qualityProfile);
  const unit = plan.metadata.measurementUnit;
  const ext = plan.exterior;

  const plotWM = toMeters(plan.metadata.plotWidth, unit);
  const plotLM = toMeters(plan.metadata.plotLength, unit);

  // Compute building bounding footprint from rooms/walls
  const footprint = useMemo(() => {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const fl of plan.floors) {
      for (const r of fl.rooms) {
        const b = calculatePolygonBounds(r.polygon2D);
        if (b.minX < minX) minX = b.minX;
        if (b.minY < minY) minY = b.minY;
        if (b.maxX > maxX) maxX = b.maxX;
        if (b.maxY > maxY) maxY = b.maxY;
      }
    }
    if (!Number.isFinite(minX)) {
      return null;
    }
    return {
      minXM: toMeters(minX, unit),
      minZM: toMeters(minY, unit),
      maxXM: toMeters(maxX, unit),
      maxZM: toMeters(maxY, unit),
      wM: toMeters(maxX - minX, unit),
      lM: toMeters(maxY - minY, unit),
      cxM: toMeters((minX + maxX) / 2, unit),
      czM: toMeters((minY + maxY) / 2, unit),
    };
  }, [plan.floors, unit]);

  const topFloorTopM = useMemo(() => {
    let maxH = 0;
    for (const fl of plan.floors) {
      if (!fl.visible) continue;
      const top = toMeters(fl.elevation + fl.floorToFloorHeight, unit);
      if (top > maxH) maxH = top;
    }
    return maxH;
  }, [plan.floors, unit]);

  const roofMat = getMaterialById(ext.roofMaterialId);
  const roofTex = useMemo(
    () => getProceduralTexture(ext.roofMaterialId, ext.roofColor || roofMat.color, quality),
    [ext.roofColor, ext.roofMaterialId, quality, roofMat.color]
  );

  const compMat = getMaterialById(ext.compoundWallMaterialId);
  const compTex = useMemo(
    () => getProceduralTexture(ext.compoundWallMaterialId, compMat.color, quality),
    [compMat.color, ext.compoundWallMaterialId, quality]
  );

  if (!showExterior) return null;

  const compHM = toMeters(ext.compoundWallHeight, unit);
  const gateWM = Math.min(plotWM * 0.6, toMeters(ext.mainGateWidth, unit));
  const parapetHM = toMeters(ext.parapetHeight, unit);
  const showCeilings = useEditorStore.getState().showCeilings;

  return (
    <group name="ExteriorSystem">
      {/* Plot Ground & Lawn */}
      <mesh
        position={[plotWM / 2, -0.06, plotLM / 2]}
        receiveShadow={quality !== "low"}
      >
        <boxGeometry args={[plotWM, 0.1, plotLM]} />
        <meshStandardMaterial
          color={ext.gardenEnabled ? "#2F4F3A" : "#334155"}
          roughness={0.95}
        />
      </mesh>

      {/* Driveway & Parking Area */}
      {ext.drivewayEnabled && (
        <mesh position={[plotWM * 0.22, -0.005, plotLM * 0.15]} receiveShadow>
          <boxGeometry args={[gateWM, 0.02, plotLM * 0.3]} />
          <meshStandardMaterial color="#475569" roughness={0.85} />
        </mesh>
      )}
      {ext.parkingEnabled && (
        <mesh position={[plotWM * 0.22, 0.002, plotLM * 0.22]} receiveShadow>
          <boxGeometry args={[gateWM * 0.9, 0.02, 5.0]} />
          <meshStandardMaterial color="#64748B" roughness={0.8} />
        </mesh>
      )}

      {/* Compound Wall & Main Gate */}
      {ext.compoundWallEnabled && (
        <group>
          {/* Back Wall */}
          <mesh position={[plotWM / 2, compHM / 2, plotLM]} castShadow receiveShadow>
            <boxGeometry args={[plotWM, compHM, 0.22]} />
            <meshStandardMaterial
              color={compMat.color}
              map={compTex ?? undefined}
              roughness={compMat.roughness}
            />
          </mesh>
          {/* Left Wall */}
          <mesh position={[0, compHM / 2, plotLM / 2]} castShadow receiveShadow>
            <boxGeometry args={[0.22, compHM, plotLM]} />
            <meshStandardMaterial
              color={compMat.color}
              map={compTex ?? undefined}
              roughness={compMat.roughness}
            />
          </mesh>
          {/* Right Wall */}
          <mesh position={[plotWM, compHM / 2, plotLM / 2]} castShadow receiveShadow>
            <boxGeometry args={[0.22, compHM, plotLM]} />
            <meshStandardMaterial
              color={compMat.color}
              map={compTex ?? undefined}
              roughness={compMat.roughness}
            />
          </mesh>
          {/* Front Wall Left & Right of Gate */}
          <mesh
            position={[Math.max(0.5, (plotWM * 0.22 - gateWM / 2) / 2), compHM / 2, 0]}
            castShadow
          >
            <boxGeometry args={[Math.max(0.5, plotWM * 0.22 - gateWM / 2), compHM, 0.22]} />
            <meshStandardMaterial color={compMat.color} map={compTex ?? undefined} />
          </mesh>
          <mesh
            position={[
              (plotWM * 0.22 + gateWM / 2 + plotWM) / 2,
              compHM / 2,
              0,
            ]}
            castShadow
          >
            <boxGeometry
              args={[Math.max(0.5, plotWM - (plotWM * 0.22 + gateWM / 2)), compHM, 0.22]}
            />
            <meshStandardMaterial color={compMat.color} map={compTex ?? undefined} />
          </mesh>
          {/* Main Entrance Gate */}
          <mesh position={[plotWM * 0.22, compHM * 0.48, 0]} castShadow>
            <boxGeometry args={[gateWM - 0.1, compHM * 0.9, 0.08]} />
            <meshStandardMaterial
              color={
                ext.mainGateStyle === "solid-wood"
                  ? "#8C5A32"
                  : ext.mainGateStyle === "wrought-iron"
                  ? "#0F172A"
                  : "#334155"
              }
              metalness={ext.mainGateStyle === "solid-wood" ? 0.1 : 0.7}
              roughness={0.4}
            />
          </mesh>
        </group>
      )}

      {/* Garden Landscaping Trees */}
      {ext.gardenEnabled &&
        [
          [plotWM * 0.85, plotLM * 0.12],
          [plotWM * 0.9, plotLM * 0.88],
          [plotWM * 0.08, plotLM * 0.86],
        ].map(([tx, tz], idx) => (
          <group key={idx} position={[tx, 0, tz]}>
            <mesh position={[0, 1.1, 0]} castShadow>
              <cylinderGeometry args={[0.14, 0.2, 2.2, 10]} />
              <meshStandardMaterial color="#6B4423" roughness={0.9} />
            </mesh>
            <mesh position={[0, 2.7, 0]} castShadow>
              <dodecahedronGeometry args={[1.25, 1]} />
              <meshStandardMaterial color="#2D6A4F" roughness={0.85} />
            </mesh>
          </group>
        ))}

      {/* Roof & Parapet & Rainwater Downspouts (shown when ceilings/roof enabled) */}
      {footprint && showCeilings && topFloorTopM > 0.5 && (
        <group position={[footprint.cxM, topFloorTopM, footprint.czM]}>
          {ext.roofType === "sloped" ? (
            <mesh
              position={[0, (Math.min(footprint.wM, footprint.lM) * 0.25) / 2, 0]}
              rotation={[0, Math.PI / 4, 0]}
              castShadow
            >
              <coneGeometry
                args={[
                  Math.hypot(footprint.wM, footprint.lM) * 0.56,
                  Math.max(1.4, Math.min(footprint.wM, footprint.lM) * 0.28),
                  4,
                ]}
              />
              <meshStandardMaterial
                color={ext.roofColor || roofMat.color}
                map={roofTex ?? undefined}
                roughness={roofMat.roughness}
                metalness={roofMat.metalness}
              />
            </mesh>
          ) : (
            <group>
              {/* Flat / Terrace Slab */}
              <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
                <boxGeometry args={[footprint.wM + 0.6, 0.16, footprint.lM + 0.6]} />
                <meshStandardMaterial
                  color={ext.roofColor || roofMat.color}
                  map={roofTex ?? undefined}
                  roughness={roofMat.roughness}
                />
              </mesh>
              {/* Parapet Walls */}
              {parapetHM > 0.05 && (
                <>
                  <mesh position={[0, parapetHM / 2 + 0.14, -footprint.lM / 2 - 0.2]}>
                    <boxGeometry args={[footprint.wM + 0.6, parapetHM, 0.16]} />
                    <meshStandardMaterial color={ext.facadeColor} roughness={0.85} />
                  </mesh>
                  <mesh position={[0, parapetHM / 2 + 0.14, footprint.lM / 2 + 0.2]}>
                    <boxGeometry args={[footprint.wM + 0.6, parapetHM, 0.16]} />
                    <meshStandardMaterial color={ext.facadeColor} roughness={0.85} />
                  </mesh>
                  <mesh position={[-footprint.wM / 2 - 0.2, parapetHM / 2 + 0.14, 0]}>
                    <boxGeometry args={[0.16, parapetHM, footprint.lM + 0.4]} />
                    <meshStandardMaterial color={ext.facadeColor} roughness={0.85} />
                  </mesh>
                  <mesh position={[footprint.wM / 2 + 0.2, parapetHM / 2 + 0.14, 0]}>
                    <boxGeometry args={[0.16, parapetHM, footprint.lM + 0.4]} />
                    <meshStandardMaterial color={ext.facadeColor} roughness={0.85} />
                  </mesh>
                </>
              )}
            </group>
          )}
        </group>
      )}

      {/* Rainwater Drainage Downspouts */}
      {footprint && ext.rainwaterDrainageEnabled && topFloorTopM > 0.5 && (
        <>
          {[
            [footprint.minXM - 0.08, footprint.minZM - 0.08],
            [footprint.maxXM + 0.08, footprint.minZM - 0.08],
            [footprint.maxXM + 0.08, footprint.maxZM + 0.08],
          ].map(([rx, rz], i) => (
            <mesh key={i} position={[rx, topFloorTopM / 2, rz]}>
              <cylinderGeometry args={[0.045, 0.045, topFloorTopM, 8]} />
              <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.4} />
            </mesh>
          ))}
        </>
      )}

      {/* Exterior Sconce Lighting */}
      {footprint && ext.exteriorLightsEnabled && (
        <>
          <pointLight
            position={[footprint.cxM, 2.6, footprint.minZM - 0.8]}
            color="#FDE68A"
            intensity={4}
            distance={10}
            decay={2}
          />
          <mesh position={[footprint.cxM - 1.5, 2.2, footprint.minZM - 0.15]}>
            <boxGeometry args={[0.14, 0.28, 0.12]} />
            <meshStandardMaterial
              color="#FEF08A"
              emissive="#FDE047"
              emissiveIntensity={1.2}
            />
          </mesh>
          <mesh position={[footprint.cxM + 1.5, 2.2, footprint.minZM - 0.15]}>
            <boxGeometry args={[0.14, 0.28, 0.12]} />
            <meshStandardMaterial
              color="#FEF08A"
              emissive="#FDE047"
              emissiveIntensity={1.2}
            />
          </mesh>
        </>
      )}
    </group>
  );
}
