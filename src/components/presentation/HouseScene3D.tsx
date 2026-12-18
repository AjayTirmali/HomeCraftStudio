"use client";

import React, { useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { Grid, Html, Line } from "@react-three/drei";
import type { PresentationHousePlan } from "./presentation.types";
import type { PresentationStep } from "./PresentationTimeline";
import { toMeters } from "@/lib/geometry/units";
import { calculatePolygonBounds } from "@/lib/geometry/polygon";
import { CameraRig } from "./CameraRig";
import { HologramTransition } from "./HologramTransition";
import { WallSystem } from "@/components/scene3d/WallSystem";
import { FloorSystem } from "@/components/scene3d/FloorSystem";
import { DoorSystem } from "@/components/scene3d/DoorSystem";
import { WindowSystem } from "@/components/scene3d/WindowSystem";
import { StaircaseSystem } from "@/components/scene3d/StaircaseSystem";
import { FurnitureModelParts } from "@/components/scene3d/FurnitureSystem";

function BlueprintPolygons({
  presPlan,
}: {
  presPlan: PresentationHousePlan;
}) {
  const unit = presPlan.sourcePlan.metadata.measurementUnit;
  return (
    <group>
      {presPlan.rooms.map((rm) => {
        const elevM = toMeters(rm.elevation, unit) + 0.04;
        const pts: [number, number, number][] = [
          ...rm.polygon2D.map(
            (p) =>
              [toMeters(p.x, unit), elevM, toMeters(p.y, unit)] as [
                number,
                number,
                number,
              ]
          ),
          [
            toMeters(rm.polygon2D[0].x, unit),
            elevM,
            toMeters(rm.polygon2D[0].y, unit),
          ],
        ];
        const b = calculatePolygonBounds(rm.polygon2D);
        return (
          <group key={`bp-${rm.id}`}>
            <Line points={pts} color="#00D2FF" lineWidth={2} />
            <Html
              position={[
                toMeters(b.centerX, unit),
                elevM + 0.1,
                toMeters(b.centerY, unit),
              ]}
              center
              style={{ pointerEvents: "none" }}
            >
              <div className="whitespace-nowrap rounded border border-cyan-400/50 bg-[#040812]/90 px-2 py-0.5 font-mono text-[10px] text-cyan-300">
                {rm.name} ({rm.dimensions.width.toFixed(0)}×
                {rm.dimensions.length.toFixed(0)} {unit})
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

export function HouseScene3D({
  presPlan,
  step,
  stepElapsedSec,
  manualOverride,
  onManualInteract,
  walkthroughRoomId,
  reducedQuality,
  canvasRef,
}: {
  presPlan: PresentationHousePlan;
  step: PresentationStep;
  stepElapsedSec: number;
  manualOverride: boolean;
  onManualInteract: () => void;
  walkthroughRoomId: string | null;
  reducedQuality: boolean;
  canvasRef?: React.RefObject<HTMLCanvasElement | null>;
}) {
  const plan = presPlan.sourcePlan;
  const unit = plan.metadata.measurementUnit;
  const plotWM = toMeters(plan.metadata.plotWidth, unit);
  const plotLM = toMeters(plan.metadata.plotLength, unit);

  const floorElevations = useMemo(() => {
    const map = new Map<string, number>();
    for (const fl of plan.floors) {
      map.set(fl.id, toMeters(fl.elevation, unit));
    }
    return map;
  }, [plan.floors, unit]);

  const emptyOffsets = useMemo(() => new Map<string, number>(), []);

  const activeRoom =
    step.kind === "room-showcase" && step.roomId
      ? presPlan.rooms.find((r) => r.id === step.roomId) ?? null
      : null;

  // Step 00 extrusion factor 0 -> 1
  const extrudeProgress =
    step.kind === "blueprint-extrude"
      ? Math.min(1, Math.max(0.02, (stepElapsedSec - 1.5) / 3.2))
      : 1;

  // Solid reveal progress in room-showcase (1.5s hologram-to-solid)
  const roomSolidOpacity =
    step.kind === "room-showcase"
      ? Math.min(1, stepElapsedSec / 1.5)
      : 1;

  return (
    <Canvas
      shadows={!reducedQuality}
      dpr={reducedQuality ? [1, 1] : [1, 1.75]}
      camera={{ position: [plotWM / 2, 24, plotLM / 2], fov: 46, near: 0.1, far: 300 }}
      gl={{ antialias: !reducedQuality, preserveDrawingBuffer: true }}
      onCreated={({ gl }) => {
        if (canvasRef) canvasRef.current = gl.domElement;
      }}
    >
      <color attach="background" args={["#040812"]} />
      <fog attach="fog" args={["#040812", 40, 140]} />

      <ambientLight intensity={step.kind === "blueprint-extrude" ? 0.4 : 0.65} />
      <directionalLight
        position={[plotWM + 12, 22, plotLM + 8]}
        intensity={step.kind === "blueprint-extrude" ? 0.5 : 1.35}
        color="#FFFBEB"
        castShadow={!reducedQuality}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      {/* Glowing Blueprint Grid Floor */}
      <Grid
        position={[plotWM / 2, -0.01, plotLM / 2]}
        args={[Math.max(45, plotWM * 2.4), Math.max(45, plotLM * 2.4)]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#0B2447"
        sectionSize={5}
        sectionThickness={1}
        sectionColor="#00D2FF"
        fadeDistance={75}
        infiniteGrid
      />

      {step.kind === "blueprint-extrude" && (
        <group>
          <BlueprintPolygons presPlan={presPlan} />
          {/* Wireframe Extruding Walls */}
          {plan.walls.map((w) => {
            const sx = toMeters(w.start.x, unit);
            const sz = toMeters(w.start.y, unit);
            const ex = toMeters(w.end.x, unit);
            const ez = toMeters(w.end.y, unit);
            const len = Math.hypot(ex - sx, ez - sz);
            const ang = Math.atan2(ez - sz, ex - sx);
            const hM = Math.max(0.05, toMeters(w.height, unit) * extrudeProgress);
            const tM = Math.max(0.08, toMeters(w.thickness, unit));
            const elev = floorElevations.get(w.floorId) ?? 0;

            return (
              <mesh
                key={`ext-${w.id}`}
                position={[(sx + ex) / 2, elev + hM / 2, (sz + ez) / 2]}
                rotation={[0, -ang, 0]}
              >
                <boxGeometry args={[len, hM, tM]} />
                <meshBasicMaterial
                  color="#00D2FF"
                  wireframe
                  transparent
                  opacity={0.75}
                />
              </mesh>
            );
          })}
        </group>
      )}

      {step.kind !== "blueprint-extrude" && (
        <group>
          <FloorSystem
            floors={
              activeRoom
                ? plan.floors.map((f) => ({
                    ...f,
                    rooms: f.rooms.map((r) => ({
                      ...r,
                      visible: r.id === activeRoom.id,
                    })),
                  }))
                : plan.floors
            }
            unit={unit}
            explodedOffsetMap={emptyOffsets}
          />

          <WallSystem
            walls={
              activeRoom
                ? plan.walls.filter(
                    (w) =>
                      w.roomId === activeRoom.id ||
                      w.floorId === activeRoom.floorId
                  )
                : plan.walls
            }
            doors={plan.doors}
            windows={plan.windows}
            floorElevations={floorElevations}
            explodedOffsetMap={emptyOffsets}
            unit={unit}
            cutawayHeightM={
              step.kind === "whole-cutaway"
                ? toMeters(plan.metadata.ceilingHeight, unit) * 0.85
                : undefined
            }
          />

          <DoorSystem
            doors={
              activeRoom
                ? plan.doors.filter((d) => d.floorId === activeRoom.floorId)
                : plan.doors
            }
            walls={plan.walls}
            floorElevations={floorElevations}
            explodedOffsetMap={emptyOffsets}
            unit={unit}
          />

          <WindowSystem
            windows={
              activeRoom
                ? plan.windows.filter((w) => w.floorId === activeRoom.floorId)
                : plan.windows
            }
            walls={plan.walls}
            floorElevations={floorElevations}
            explodedOffsetMap={emptyOffsets}
            unit={unit}
          />

          <StaircaseSystem
            staircases={plan.staircases}
            columns={plan.columns}
            floorElevations={floorElevations}
            explodedOffsetMap={emptyOffsets}
            unit={unit}
          />

          {/* Furniture */}
          {plan.furnitureItems
            .filter((item) => !activeRoom || item.roomId === activeRoom.id)
            .map((item) => {
              const elev = floorElevations.get(item.floorId) ?? 0;
              return (
                <group
                  key={`pres-f-${item.id}`}
                  position={[
                    toMeters(item.x, unit),
                    elev + toMeters(item.z, unit),
                    toMeters(item.y, unit),
                  ]}
                  rotation={[0, (-item.rotation * Math.PI) / 180, 0]}
                  scale={roomSolidOpacity}
                >
                  <FurnitureModelParts
                    item={item}
                    w={toMeters(item.width, unit)}
                    d={toMeters(item.depth, unit)}
                    h={toMeters(item.height, unit)}
                    isSelected={false}
                  />
                </group>
              );
            })}

          {/* Warm Spotlight & Hologram Transition for Active Room */}
          {activeRoom && (
            <>
              <HologramTransition
                room={activeRoom}
                unit={unit}
                stepElapsedSec={stepElapsedSec}
              />
              <pointLight
                position={[
                  activeRoom.cameraTarget[0],
                  activeRoom.cameraTarget[1] + 1.2,
                  activeRoom.cameraTarget[2],
                ]}
                color="#FFE8C2"
                intensity={6 * roomSolidOpacity}
                distance={14}
                decay={2}
              />
            </>
          )}
        </group>
      )}

      <CameraRig
        presPlan={presPlan}
        step={step}
        stepElapsedSec={stepElapsedSec}
        manualOverride={manualOverride}
        onManualInteract={onManualInteract}
        walkthroughRoomId={walkthroughRoomId}
      />
    </Canvas>
  );
}
