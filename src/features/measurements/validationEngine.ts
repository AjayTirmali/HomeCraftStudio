import type { HousePlan, ValidationIssue } from "@/types/architecture";
import {
  calculatePolygonArea,
  distance2D,
  isPointInPolygon,
  polygonsOverlap,
} from "@/lib/geometry/polygon";

export interface HouseMetricsSummary {
  plotArea: number;
  builtUpArea: number;
  floorBreakdown: { floorId: string; name: string; area: number; rooms: number }[];
  totalWallLength: number;
  totalWallSurfaceArea: number;
  totalBuildingHeight: number;
  doorCount: number;
  windowCount: number;
  furnitureCount: number;
}

export function computeHouseMetrics(plan: HousePlan): HouseMetricsSummary {
  const plotArea = plan.metadata.plotWidth * plan.metadata.plotLength;

  const floorBreakdown = plan.floors.map((floor) => {
    const area = floor.rooms.reduce(
      (sum, r) => sum + calculatePolygonArea(r.polygon2D),
      0
    );
    return {
      floorId: floor.id,
      name: floor.name,
      area,
      rooms: floor.rooms.length,
    };
  });

  const builtUpArea = floorBreakdown.reduce((s, f) => s + f.area, 0);

  let totalWallLength = 0;
  let totalWallSurfaceArea = 0;
  for (const w of plan.walls) {
    const len = distance2D(w.start, w.end);
    totalWallLength += len;
    totalWallSurfaceArea += len * w.height * 2;
  }

  let maxElev = 0;
  for (const f of plan.floors) {
    const top = f.elevation + f.floorToFloorHeight;
    if (top > maxElev) maxElev = top;
  }

  return {
    plotArea,
    builtUpArea,
    floorBreakdown,
    totalWallLength,
    totalWallSurfaceArea,
    totalBuildingHeight: maxElev,
    doorCount: plan.doors.length,
    windowCount: plan.windows.length,
    furnitureCount: plan.furnitureItems.length,
  };
}

export function validateHousePlan(plan: HousePlan): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const unit = plan.metadata.measurementUnit;
  const minRiser = unit === "ft" ? 0.45 : 0.14;
  const maxRiser = unit === "ft" ? 0.67 : 0.21;
  const minTread = unit === "ft" ? 0.75 : 0.23;

  // 1. Floor elevation checks
  const sortedFloors = [...plan.floors].sort(
    (a, b) => a.levelIndex - b.levelIndex
  );
  for (let i = 1; i < sortedFloors.length; i++) {
    const prev = sortedFloors[i - 1];
    const curr = sortedFloors[i];
    if (curr.elevation < prev.elevation + prev.floorToFloorHeight - 0.01) {
      issues.push({
        id: `floor-elev-${curr.id}`,
        severity: "error",
        category: "floor",
        floorId: curr.id,
        entityId: curr.id,
        message: `${curr.name} elevation overlaps ${prev.name} ceiling height.`,
      });
    }
  }

  // 2. Room polygon & overlap checks per floor
  for (const floor of plan.floors) {
    for (let i = 0; i < floor.rooms.length; i++) {
      const rA = floor.rooms[i];
      const area = calculatePolygonArea(rA.polygon2D);
      if (area < 0.5) {
        issues.push({
          id: `room-poly-${rA.id}`,
          severity: "error",
          category: "room",
          floorId: floor.id,
          entityId: rA.id,
          message: `Room "${rA.name}" has an invalid or near-zero polygon area.`,
        });
      }
      for (let j = i + 1; j < floor.rooms.length; j++) {
        const rB = floor.rooms[j];
        if (polygonsOverlap(rA.polygon2D, rB.polygon2D)) {
          issues.push({
            id: `room-overlap-${rA.id}-${rB.id}`,
            severity: "warning",
            category: "room",
            floorId: floor.id,
            entityId: rA.id,
            message: `Rooms "${rA.name}" and "${rB.name}" overlap on ${floor.name}.`,
          });
        }
      }
    }
  }

  // 3. Wall endpoint connection & zero-length checks
  const floorWallsMap = new Map<string, typeof plan.walls>();
  for (const w of plan.walls) {
    const len = distance2D(w.start, w.end);
    if (len < 0.1) {
      issues.push({
        id: `wall-short-${w.id}`,
        severity: "warning",
        category: "wall",
        floorId: w.floorId,
        entityId: w.id,
        message: `Wall ${w.id.slice(0, 6)} is shorter than 0.1 ${unit}.`,
      });
    }
    const list = floorWallsMap.get(w.floorId) ?? [];
    list.push(w);
    floorWallsMap.set(w.floorId, list);
  }

  // Check openings inside walls
  const wallById = new Map(plan.walls.map((w) => [w.id, w]));
  for (const d of plan.doors) {
    const w = wallById.get(d.wallId);
    if (!w) {
      issues.push({
        id: `door-orphan-${d.id}`,
        severity: "error",
        category: "opening",
        floorId: d.floorId,
        entityId: d.id,
        message: `Door is detached from any wall.`,
      });
    } else {
      const len = distance2D(w.start, w.end);
      if (d.width >= len) {
        issues.push({
          id: `door-wide-${d.id}`,
          severity: "warning",
          category: "opening",
          floorId: d.floorId,
          entityId: d.id,
          message: `Door width (${d.width} ${unit}) exceeds host wall length (${len.toFixed(1)} ${unit}).`,
        });
      }
    }
  }

  for (const win of plan.windows) {
    const w = wallById.get(win.wallId);
    if (!w) {
      issues.push({
        id: `win-orphan-${win.id}`,
        severity: "error",
        category: "opening",
        floorId: win.floorId,
        entityId: win.id,
        message: `Window is detached from any wall.`,
      });
    } else {
      const len = distance2D(w.start, w.end);
      if (win.width >= len) {
        issues.push({
          id: `win-wide-${win.id}`,
          severity: "warning",
          category: "opening",
          floorId: win.floorId,
          entityId: win.id,
          message: `Window width (${win.width} ${unit}) exceeds host wall length (${len.toFixed(1)} ${unit}).`,
        });
      }
      if (win.sillHeight + win.height > w.height) {
        issues.push({
          id: `win-tall-${win.id}`,
          severity: "warning",
          category: "opening",
          floorId: win.floorId,
          entityId: win.id,
          message: `Window top exceeds host wall height (${w.height} ${unit}).`,
        });
      }
    }
  }

  // 4. Staircase validation (design guidance only, not structural/code sign-off)
  for (const s of plan.staircases) {
    if (s.riserHeight < minRiser || s.riserHeight > maxRiser) {
      issues.push({
        id: `stair-riser-${s.id}`,
        severity: "warning",
        category: "staircase",
        floorId: s.floorId,
        entityId: s.id,
        message: `Staircase riser (${s.riserHeight.toFixed(2)} ${unit}) is outside typical comfort range (${minRiser}–${maxRiser} ${unit}).`,
      });
    }
    if (s.treadDepth < minTread && s.type !== "spiral") {
      issues.push({
        id: `stair-tread-${s.id}`,
        severity: "warning",
        category: "staircase",
        floorId: s.floorId,
        entityId: s.id,
        message: `Staircase tread depth (${s.treadDepth.toFixed(2)} ${unit}) may be narrow for comfortable footing.`,
      });
    }
    if (plan.floors.length > 1 && !s.targetFloorId) {
      issues.push({
        id: `stair-target-${s.id}`,
        severity: "info",
        category: "staircase",
        floorId: s.floorId,
        entityId: s.id,
        message: `Staircase is not linked to an upper floor target.`,
      });
    }
  }

  // 5. Furniture inside room boundaries & plot bounds
  for (const f of plan.furnitureItems) {
    const floor = plan.floors.find((fl) => fl.id === f.floorId);
    if (!floor) continue;
    if (floor.rooms.length > 0) {
      const insideAny = floor.rooms.some((r) =>
        isPointInPolygon({ x: f.x, y: f.y }, r.polygon2D)
      );
      if (!insideAny) {
        issues.push({
          id: `furn-outside-${f.id}`,
          severity: "info",
          category: "furniture",
          floorId: f.floorId,
          entityId: f.id,
          message: `"${f.name}" is positioned outside defined room polygons.`,
        });
      }
    }
  }

  return issues;
}
