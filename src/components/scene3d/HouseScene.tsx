"use client";

import React, { useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { Grid, Html } from "@react-three/drei";
import { useHouseStore } from "@/store/houseStore";
import { useEditorStore } from "@/store/editorStore";
import { toMeters } from "@/lib/geometry/units";
import { calculatePolygonBounds } from "@/lib/geometry/polygon";
import { WallSystem } from "./WallSystem";
import { FloorSystem } from "./FloorSystem";
import { DoorSystem } from "./DoorSystem";
import { WindowSystem } from "./WindowSystem";
import { StaircaseSystem } from "./StaircaseSystem";
import { FurnitureSystem } from "./FurnitureSystem";
import { ExteriorSystem } from "./ExteriorSystem";
import { CameraController } from "./CameraController";
import { WalkthroughController } from "./WalkthroughController";

export function HouseScene({
  mode = "orbit",
  canvasDomRef,
}: {
  mode?: "orbit" | "walk";
  canvasDomRef?: React.RefObject<HTMLCanvasElement | null>;
}) {
  const plan = useHouseStore((s) => s.plan);
  const activeFloorId = useEditorStore((s) => s.activeFloorId);
  const isolateActiveFloor = useEditorStore((s) => s.isolateActiveFloor);
  const showGrid = useEditorStore((s) => s.showGrid);
  const showWalls = useEditorStore((s) => s.showWalls);
  const showFurniture = useEditorStore((s) => s.showFurniture);
  const showLabels = useEditorStore((s) => s.showLabels);
  const sectionMode = useEditorStore((s) => s.sectionMode);
  const cutawayHeightRatio = useEditorStore((s) => s.cutawayHeightRatio);
  const quality = useEditorStore((s) => s.qualityProfile);
  const sunTimeOfDay = useEditorStore((s) => s.sunTimeOfDay);
  const setSelected = useEditorStore((s) => s.setSelected);

  const floorElevations = useMemo(() => {
    const map = new Map<string, number>();
    if (!plan) return map;
    for (const fl of plan.floors) {
      map.set(fl.id, toMeters(fl.elevation, plan.metadata.measurementUnit));
    }
    return map;
  }, [plan]);

  const explodedOffsetMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!plan) return map;
    const sorted = [...plan.floors].sort((a, b) => a.levelIndex - b.levelIndex);
    sorted.forEach((fl, idx) => {
      map.set(fl.id, sectionMode === "exploded" ? idx * 2.4 : 0);
    });
    return map;
  }, [plan, sectionMode]);

  if (!plan) return null;

  const unit = plan.metadata.measurementUnit;
  const visibleFloors = plan.floors.filter((f) =>
    isolateActiveFloor ? f.id === activeFloorId : f.visible
  );
  const visibleFloorIds = new Set(visibleFloors.map((f) => f.id));

  const visibleWalls = plan.walls.filter((w) => visibleFloorIds.has(w.floorId));
  const visibleDoors = plan.doors.filter((d) => visibleFloorIds.has(d.floorId));
  const visibleWindows = plan.windows.filter((w) =>
    visibleFloorIds.has(w.floorId)
  );
  const visibleStairs = plan.staircases.filter((s) =>
    visibleFloorIds.has(s.floorId)
  );
  const visibleColumns = plan.columns.filter((c) =>
    visibleFloorIds.has(c.floorId)
  );
  const visibleFurniture = plan.furnitureItems.filter((f) =>
    visibleFloorIds.has(f.floorId)
  );

  // Horizontal cutaway height in meters
  const cutawayHeightM =
    sectionMode === "horizontal-cutaway"
      ? toMeters(plan.metadata.ceilingHeight, unit) * cutawayHeightRatio
      : undefined;

  // Sun angle from time of day (6 = sunrise, 12 = noon, 18 = sunset, 22 = night)
  const sunProgress = ((sunTimeOfDay - 6) / 12) * Math.PI;
  const isDay = sunTimeOfDay >= 6 && sunTimeOfDay <= 19;
  const sunY = isDay ? Math.max(2, Math.sin(sunProgress) * 28) : -5;
  const sunX = Math.cos(sunProgress) * 26;
  const skyBg = isDay
    ? sunTimeOfDay < 8 || sunTimeOfDay > 17
      ? "#1E293B"
      : "#0B1220"
    : "#030712";

  const plotWM = toMeters(plan.metadata.plotWidth, unit);
  const plotLM = toMeters(plan.metadata.plotLength, unit);

  return (
    <div className="relative h-full w-full bg-[#060B16]">
      <Canvas
        shadows={quality !== "low"}
        dpr={quality === "low" ? [1, 1] : quality === "balanced" ? [1, 1.5] : [1, 2]}
        camera={{
          position: [plotWM * 1.1, 14, plotLM * 1.1],
          fov: 48,
          near: 0.1,
          far: 400,
        }}
        gl={{
          antialias: quality !== "low",
          preserveDrawingBuffer: true,
          localClippingEnabled: true,
        }}
        onCreated={({ gl }) => {
          if (canvasDomRef) {
            canvasDomRef.current = gl.domElement;
          }
        }}
        onPointerMissed={() => setSelected(null)}
      >
        <color attach="background" args={[skyBg]} />
        <fog attach="fog" args={[skyBg, 45, 160]} />

        <ambientLight intensity={isDay ? 0.55 : 0.25} />
        <hemisphereLight
          args={["#BAE6FD", "#1E293B", isDay ? 0.5 : 0.18]}
        />
        <directionalLight
          position={[plotWM / 2 + sunX, Math.max(4, sunY), plotLM / 2 - 12]}
          intensity={isDay ? 1.4 : 0.25}
          color={
            sunTimeOfDay < 8 || sunTimeOfDay > 17 ? "#FDBA74" : "#FFFBEB"
          }
          castShadow={quality !== "low"}
          shadow-mapSize-width={quality === "high" ? 2048 : 1024}
          shadow-mapSize-height={quality === "high" ? 2048 : 1024}
          shadow-camera-near={1}
          shadow-camera-far={90}
          shadow-camera-left={-30}
          shadow-camera-right={30}
          shadow-camera-top={30}
          shadow-camera-bottom={-30}
        />

        {showGrid && (
          <Grid
            position={[plotWM / 2, -0.004, plotLM / 2]}
            args={[Math.max(40, plotWM * 2), Math.max(40, plotLM * 2)]}
            cellSize={1}
            cellThickness={0.5}
            cellColor="#1E293B"
            sectionSize={5}
            sectionThickness={1}
            sectionColor="#0E7490"
            fadeDistance={80}
            infiniteGrid
          />
        )}

        <group
          onClick={(e) => {
            if (sectionMode === "vertical-section") e.stopPropagation();
          }}
        >
          <ExteriorSystem plan={plan} />
          <FloorSystem
            floors={visibleFloors}
            unit={unit}
            explodedOffsetMap={explodedOffsetMap}
          />
          {showWalls && (
            <WallSystem
              walls={
                sectionMode === "vertical-section"
                  ? visibleWalls.filter(
                      (w) =>
                        (w.start.y + w.end.y) / 2 >=
                        plan.metadata.plotLength * (1 - cutawayHeightRatio)
                    )
                  : visibleWalls
              }
              doors={visibleDoors}
              windows={visibleWindows}
              floorElevations={floorElevations}
              explodedOffsetMap={explodedOffsetMap}
              unit={unit}
              cutawayHeightM={cutawayHeightM}
            />
          )}
          <DoorSystem
            doors={visibleDoors}
            walls={visibleWalls}
            floorElevations={floorElevations}
            explodedOffsetMap={explodedOffsetMap}
            unit={unit}
          />
          <WindowSystem
            windows={visibleWindows}
            walls={visibleWalls}
            floorElevations={floorElevations}
            explodedOffsetMap={explodedOffsetMap}
            unit={unit}
          />
          <StaircaseSystem
            staircases={visibleStairs}
            columns={visibleColumns}
            floorElevations={floorElevations}
            explodedOffsetMap={explodedOffsetMap}
            unit={unit}
          />
          {showFurniture && (
            <FurnitureSystem
              items={visibleFurniture}
              floorElevations={floorElevations}
              explodedOffsetMap={explodedOffsetMap}
              unit={unit}
              allowGizmo={mode === "orbit"}
            />
          )}

          {/* Room floating 3D labels */}
          {showLabels &&
            mode === "orbit" &&
            visibleFloors.map((fl) =>
              fl.rooms.map((rm) => {
                if (rm.visible === false) return null;
                const b = calculatePolygonBounds(rm.polygon2D);
                const elevM =
                  (floorElevations.get(fl.id) ?? 0) +
                  (explodedOffsetMap.get(fl.id) ?? 0);
                return (
                  <Html
                    key={`lbl-${rm.id}`}
                    position={[
                      toMeters(b.centerX, unit),
                      elevM + toMeters(rm.wallHeight, unit) + 0.35,
                      toMeters(b.centerY, unit),
                    ]}
                    center
                    distanceFactor={16}
                    style={{ pointerEvents: "none" }}
                  >
                    <div className="whitespace-nowrap rounded border border-cyan-500/40 bg-slate-950/80 px-2 py-0.5 text-[10px] font-medium text-cyan-200 backdrop-blur">
                      {rm.name}
                    </div>
                  </Html>
                );
              })
            )}
        </group>

        {mode === "walk" ? (
          <WalkthroughController plan={plan} />
        ) : (
          <CameraController plan={plan} />
        )}
      </Canvas>
    </div>
  );
}
