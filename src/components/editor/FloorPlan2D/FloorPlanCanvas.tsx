"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useHouseStore } from "@/store/houseStore";
import { useEditorStore } from "@/store/editorStore";
import {
  calculatePolygonBounds,
  distance2D,
  isPointInPolygon,
  projectPointToSegment,
} from "@/lib/geometry/polygon";
import { formatArea, formatLength } from "@/lib/geometry/units";
import {
  catalogDimensionsInUnit,
  getCatalogItem,
} from "@/features/furniture/furnitureCatalog";
import type { Point2D, Room, Wall } from "@/types/architecture";
import {
  Compass,
  Maximize2,
  Move,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

type DragState =
  | { kind: "pan"; startClientX: number; startClientY: number; origPanX: number; origPanY: number }
  | { kind: "move-room"; roomId: string; lastWorld: Point2D; snapshotTaken: boolean }
  | { kind: "move-wall-end"; wallId: string; endKey: "start" | "end"; snapshotTaken: boolean }
  | { kind: "move-door"; doorId: string; wallId: string; snapshotTaken: boolean }
  | { kind: "move-window"; windowId: string; wallId: string; snapshotTaken: boolean }
  | { kind: "move-furniture"; itemId: string; offsetX: number; offsetY: number; snapshotTaken: boolean }
  | { kind: "move-staircase"; stairId: string; offsetX: number; offsetY: number; snapshotTaken: boolean }
  | { kind: "move-column"; colId: string; offsetX: number; offsetY: number; snapshotTaken: boolean }
  | { kind: "draw-rect-room"; start: Point2D; current: Point2D }
  | null;

export function FloorPlanCanvas({
  canvasRefExternal,
}: {
  canvasRefExternal?: React.RefObject<HTMLCanvasElement | null>;
}) {
  const internalRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = canvasRefExternal ?? internalRef;
  const containerRef = useRef<HTMLDivElement | null>(null);

  const plan = useHouseStore((s) => s.plan);
  const pushSnapshot = useHouseStore((s) => s.pushSnapshot);
  const moveRoom = useHouseStore((s) => s.moveRoom);
  const addRectRoom = useHouseStore((s) => s.addRectRoom);
  const addPolygonRoom = useHouseStore((s) => s.addPolygonRoom);
  const addWall = useHouseStore((s) => s.addWall);
  const updateWall = useHouseStore((s) => s.updateWall);
  const addDoor = useHouseStore((s) => s.addDoor);
  const updateDoor = useHouseStore((s) => s.updateDoor);
  const addWindow = useHouseStore((s) => s.addWindow);
  const updateWindow = useHouseStore((s) => s.updateWindow);
  const addColumn = useHouseStore((s) => s.addColumn);
  const updateColumn = useHouseStore((s) => s.updateColumn);
  const addStaircase = useHouseStore((s) => s.addStaircase);
  const updateStaircase = useHouseStore((s) => s.updateStaircase);
  const addFurniture = useHouseStore((s) => s.addFurniture);
  const updateFurniture = useHouseStore((s) => s.updateFurniture);

  const activeTool = useEditorStore((s) => s.activeTool);
  const setActiveTool = useEditorStore((s) => s.setActiveTool);
  const activeFloorId = useEditorStore((s) => s.activeFloorId);
  const showReferenceFloors = useEditorStore((s) => s.showReferenceFloors);
  const selected = useEditorStore((s) => s.selected);
  const setSelected = useEditorStore((s) => s.setSelected);
  const pendingFurniture = useEditorStore((s) => s.pendingFurniture);
  const setPendingFurniture = useEditorStore((s) => s.setPendingFurniture);
  const snapToGrid = useEditorStore((s) => s.snapToGrid);
  const snapToAngle = useEditorStore((s) => s.snapToAngle);
  const snapToEndpoint = useEditorStore((s) => s.snapToEndpoint);
  const gridSize = useEditorStore((s) => s.gridSize);
  const showGrid = useEditorStore((s) => s.showGrid);
  const showMeasurements = useEditorStore((s) => s.showMeasurements);
  const showLabels = useEditorStore((s) => s.showLabels);
  const showFurniture = useEditorStore((s) => s.showFurniture);

  // Viewport transform: screen = pan + world * pxPerUnit
  const [pxPerUnit, setPxPerUnit] = useState(14);
  const [pan, setPan] = useState({ x: 80, y: 60 });
  const [size, setSize] = useState({ width: 900, height: 640 });
  const [drag, setDrag] = useState<DragState>(null);
  const [hoverWorld, setHoverWorld] = useState<Point2D | null>(null);
  const [wallDraftStart, setWallDraftStart] = useState<Point2D | null>(null);
  const [polyDraft, setPolyDraft] = useState<Point2D[]>([]);
  const [measurePoints, setMeasurePoints] = useState<{
    start: Point2D;
    end: Point2D | null;
  } | null>(null);
  const [spaceDown, setSpaceDown] = useState(false);

  const activeFloor = useMemo(() => {
    if (!plan) return null;
    return (
      plan.floors.find((f) => f.id === activeFloorId) ?? plan.floors[0] ?? null
    );
  }, [plan, activeFloorId]);

  // Fit plan on initial load or project switch
  const fitToPlot = useCallback(() => {
    if (!plan || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const pad = 70;
    const scaleX = (rect.width - pad * 2) / Math.max(10, plan.metadata.plotWidth);
    const scaleY =
      (rect.height - pad * 2) / Math.max(10, plan.metadata.plotLength);
    const nextPx = Math.max(4, Math.min(48, Math.min(scaleX, scaleY)));
    setPxPerUnit(nextPx);
    setPan({
      x: (rect.width - plan.metadata.plotWidth * nextPx) / 2,
      y: (rect.height - plan.metadata.plotLength * nextPx) / 2,
    });
  }, [plan]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setSize({
          width: Math.max(200, Math.floor(entry.contentRect.width)),
          height: Math.max(200, Math.floor(entry.contentRect.height)),
        });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    fitToPlot();
  }, [plan?.id, fitToPlot]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && document.activeElement?.tagName !== "INPUT") {
        setSpaceDown(true);
      }
      if (e.key === "Escape") {
        setWallDraftStart(null);
        setPolyDraft([]);
        setMeasurePoints(null);
        setPendingFurniture(null);
        setActiveTool("select");
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpaceDown(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [setActiveTool, setPendingFurniture]);

  const screenToWorld = (clientX: number, clientY: number): Point2D => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - pan.x) / pxPerUnit,
      y: (sy - pan.y) / pxPerUnit,
    };
  };

  const floorWalls = useMemo(
    () =>
      plan && activeFloor
        ? plan.walls.filter((w) => w.floorId === activeFloor.id)
        : [],
    [plan, activeFloor]
  );

  const snapPoint = useCallback(
    (raw: Point2D, anchor?: Point2D | null): Point2D => {
      let pt = { ...raw };

      // 1. Endpoint snapping to existing walls
      if (snapToEndpoint && floorWalls.length > 0) {
        const threshold = 10 / pxPerUnit;
        let bestDist = threshold;
        let bestPt: Point2D | null = null;
        for (const w of floorWalls) {
          for (const ep of [w.start, w.end]) {
            const d = distance2D(raw, ep);
            if (d < bestDist) {
              bestDist = d;
              bestPt = ep;
            }
          }
        }
        if (bestPt) return { ...bestPt };
      }

      // 2. Angle snapping (15° increments) relative to anchor
      if (snapToAngle && anchor) {
        const dx = pt.x - anchor.x;
        const dy = pt.y - anchor.y;
        const len = Math.hypot(dx, dy);
        if (len > 0.05) {
          const angle = Math.atan2(dy, dx);
          const step = (15 * Math.PI) / 180;
          const snappedAngle = Math.round(angle / step) * step;
          pt = {
            x: anchor.x + Math.cos(snappedAngle) * len,
            y: anchor.y + Math.sin(snappedAngle) * len,
          };
        }
      }

      // 3. Grid snapping
      if (snapToGrid && gridSize > 0) {
        pt = {
          x: Math.round(pt.x / gridSize) * gridSize,
          y: Math.round(pt.y / gridSize) * gridSize,
        };
      }

      return {
        x: Number(pt.x.toFixed(2)),
        y: Number(pt.y.toFixed(2)),
      };
    },
    [floorWalls, gridSize, pxPerUnit, snapToAngle, snapToEndpoint, snapToGrid]
  );

  const findNearestWall = useCallback(
    (pt: Point2D): { wall: Wall; t: number; dist: number; point: Point2D } | null => {
      let best: { wall: Wall; t: number; dist: number; point: Point2D } | null =
        null;
      for (const wall of floorWalls) {
        const proj = projectPointToSegment(pt, wall.start, wall.end);
        if (!best || proj.distance < best.dist) {
          best = { wall, t: proj.t, dist: proj.distance, point: proj.point };
        }
      }
      if (best && best.dist <= Math.max(1.2, 16 / pxPerUnit)) {
        return best;
      }
      return null;
    },
    [floorWalls, pxPerUnit]
  );

  const findRoomAt = useCallback(
    (pt: Point2D): Room | null => {
      if (!activeFloor) return null;
      for (let i = activeFloor.rooms.length - 1; i >= 0; i--) {
        const r = activeFloor.rooms[i];
        if (r.visible !== false && isPointInPolygon(pt, r.polygon2D)) {
          return r;
        }
      }
      return null;
    },
    [activeFloor]
  );

  // Canvas Pointer Handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!plan || !activeFloor) return;
    const rawWorld = screenToWorld(e.clientX, e.clientY);

    // Middle / Right click or Pan tool or Spacebar -> Pan
    if (e.button === 1 || e.button === 2 || activeTool === "pan" || spaceDown) {
      setDrag({
        kind: "pan",
        startClientX: e.clientX,
        startClientY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
      });
      return;
    }

    // Pending furniture click-to-place
    if (pendingFurniture) {
      const cat = getCatalogItem(pendingFurniture.catalogId);
      const dims = catalogDimensionsInUnit(cat, plan.metadata.measurementUnit);
      const pt = snapPoint(rawWorld);
      const room = findRoomAt(pt);
      const newId = addFurniture({
        floorId: activeFloor.id,
        roomId: room?.id,
        catalogId: cat.id,
        name: cat.name,
        category: cat.category,
        x: pt.x,
        y: pt.y,
        z: 0,
        rotation: 0,
        width: dims.width,
        depth: dims.depth,
        height: dims.height,
        color: cat.defaultColor,
        materialId: cat.defaultMaterialId,
      });
      if (newId) setSelected({ type: "furniture", id: newId });
      setPendingFurniture(null);
      return;
    }

    if (activeTool === "rect-room") {
      const pt = snapPoint(rawWorld);
      setDrag({ kind: "draw-rect-room", start: pt, current: pt });
      return;
    }

    if (activeTool === "poly-room") {
      const pt = snapPoint(rawWorld, polyDraft[polyDraft.length - 1] ?? null);
      if (
        polyDraft.length >= 3 &&
        distance2D(pt, polyDraft[0]) < Math.max(0.8, 12 / pxPerUnit)
      ) {
        const roomId = addPolygonRoom(activeFloor.id, {
          name: `Custom Room ${activeFloor.rooms.length + 1}`,
          type: "custom",
          polygon2D: polyDraft,
          createWalls: true,
        });
        if (roomId) setSelected({ type: "room", id: roomId });
        setPolyDraft([]);
        setActiveTool("select");
      } else {
        setPolyDraft([...polyDraft, pt]);
      }
      return;
    }

    if (activeTool === "wall") {
      const pt = snapPoint(rawWorld, wallDraftStart);
      if (!wallDraftStart) {
        setWallDraftStart(pt);
      } else {
        if (distance2D(wallDraftStart, pt) > 0.2) {
          const wallId = addWall(activeFloor.id, wallDraftStart, pt);
          if (wallId) setSelected({ type: "wall", id: wallId });
        }
        setWallDraftStart(pt); // Chain wall drawing; press Esc to stop
      }
      return;
    }

    if (activeTool === "door") {
      const hit = findNearestWall(rawWorld);
      if (hit) {
        const u = plan.metadata.measurementUnit;
        const newId = addDoor({
          floorId: activeFloor.id,
          wallId: hit.wall.id,
          positionAlongWall: Math.max(0.1, Math.min(0.9, hit.t)),
          width: u === "ft" ? 3 : 0.9,
          height: u === "ft" ? 7 : 2.1,
          sillHeight: 0,
          frameThickness: u === "ft" ? 0.2 : 0.06,
          doorType: "hinged",
          swingDirection: "left",
          swingInward: true,
          materialId: "furn-oak",
          color: "#6B4423",
        });
        if (newId) setSelected({ type: "door", id: newId });
      }
      return;
    }

    if (activeTool === "window") {
      const hit = findNearestWall(rawWorld);
      if (hit) {
        const u = plan.metadata.measurementUnit;
        const newId = addWindow({
          floorId: activeFloor.id,
          wallId: hit.wall.id,
          positionAlongWall: Math.max(0.12, Math.min(0.88, hit.t)),
          width: u === "ft" ? 4.5 : 1.4,
          height: u === "ft" ? 4.2 : 1.3,
          sillHeight: u === "ft" ? 2.6 : 0.8,
          frameThickness: u === "ft" ? 0.18 : 0.05,
          windowType: "casement",
          frameColor: "#1E293B",
          glassTint: "#BAE6FD",
          glassOpacity: 0.35,
        });
        if (newId) setSelected({ type: "window", id: newId });
      }
      return;
    }

    if (activeTool === "staircase") {
      const pt = snapPoint(rawWorld);
      const u = plan.metadata.measurementUnit;
      const sorted = [...plan.floors].sort(
        (a, b) => a.levelIndex - b.levelIndex
      );
      const curIdx = sorted.findIndex((f) => f.id === activeFloor.id);
      const nextFloor = sorted[curIdx + 1];
      const totalRise = nextFloor
        ? nextFloor.elevation - activeFloor.elevation
        : activeFloor.floorToFloorHeight;
      const steps = 16;
      const totalRun = u === "ft" ? 11 : 3.4;

      const newId = addStaircase({
        floorId: activeFloor.id,
        targetFloorId: nextFloor?.id,
        type: "straight",
        x: pt.x,
        y: pt.y,
        rotation: 0,
        width: u === "ft" ? 3.5 : 1.05,
        totalRise,
        totalRun,
        steps,
        riserHeight: Number((totalRise / steps).toFixed(3)),
        treadDepth: Number((totalRun / steps).toFixed(3)),
        landingLength: u === "ft" ? 3.5 : 1.05,
        landingWidth: u === "ft" ? 3.5 : 1.05,
        startingElevation: activeFloor.elevation,
        endingElevation: activeFloor.elevation + totalRise,
        materialId: "floor-oak",
        color: "#A47148",
        railingType: "glass",
        handrailHeight: u === "ft" ? 3.2 : 0.98,
      });
      if (newId) setSelected({ type: "staircase", id: newId });
      setActiveTool("select");
      return;
    }

    if (activeTool === "column") {
      const pt = snapPoint(rawWorld);
      const u = plan.metadata.measurementUnit;
      const newId = addColumn({
        floorId: activeFloor.id,
        x: pt.x,
        y: pt.y,
        width: u === "ft" ? 1.2 : 0.35,
        depth: u === "ft" ? 1.2 : 0.35,
        height: plan.metadata.ceilingHeight,
        shape: "rectangular",
        materialId: "wall-concrete",
        color: "#94A3B8",
      });
      if (newId) setSelected({ type: "column", id: newId });
      return;
    }

    if (activeTool === "measure") {
      const pt = snapPoint(rawWorld);
      if (!measurePoints || measurePoints.end !== null) {
        setMeasurePoints({ start: pt, end: null });
      } else {
        setMeasurePoints({ start: measurePoints.start, end: pt });
      }
      return;
    }

    // SELECT TOOL: Hit-test order: Wall endpoints -> Furniture -> Staircases -> Columns -> Doors/Windows -> Walls -> Rooms (drag moves entire room!)
    if (activeTool === "select") {
      const epTol = Math.max(0.6, 10 / pxPerUnit);

      // 1. Selected wall endpoints
      if (selected?.type === "wall") {
        const w = floorWalls.find((x) => x.id === selected.id);
        if (w) {
          if (distance2D(rawWorld, w.start) <= epTol) {
            setDrag({
              kind: "move-wall-end",
              wallId: w.id,
              endKey: "start",
              snapshotTaken: false,
            });
            return;
          }
          if (distance2D(rawWorld, w.end) <= epTol) {
            setDrag({
              kind: "move-wall-end",
              wallId: w.id,
              endKey: "end",
              snapshotTaken: false,
            });
            return;
          }
        }
      }

      // 2. Furniture
      if (showFurniture) {
        const floorFurn = plan.furnitureItems.filter(
          (f) => f.floorId === activeFloor.id
        );
        for (let i = floorFurn.length - 1; i >= 0; i--) {
          const f = floorFurn[i];
          const hitR = Math.max(f.width, f.depth) * 0.55;
          if (distance2D(rawWorld, { x: f.x, y: f.y }) <= hitR) {
            setSelected({ type: "furniture", id: f.id });
            if (!f.locked) {
              setDrag({
                kind: "move-furniture",
                itemId: f.id,
                offsetX: rawWorld.x - f.x,
                offsetY: rawWorld.y - f.y,
                snapshotTaken: false,
              });
            }
            return;
          }
        }
      }

      // 3. Staircases
      const floorStairs = plan.staircases.filter(
        (s) => s.floorId === activeFloor.id
      );
      for (const st of floorStairs) {
        if (
          Math.abs(rawWorld.x - st.x) <= Math.max(st.width, st.totalRun) * 0.65 &&
          Math.abs(rawWorld.y - st.y) <= Math.max(st.width, st.totalRun) * 0.65
        ) {
          setSelected({ type: "staircase", id: st.id });
          setDrag({
            kind: "move-staircase",
            stairId: st.id,
            offsetX: rawWorld.x - st.x,
            offsetY: rawWorld.y - st.y,
            snapshotTaken: false,
          });
          return;
        }
      }

      // 4. Columns
      const floorCols = plan.columns.filter((c) => c.floorId === activeFloor.id);
      for (const col of floorCols) {
        if (distance2D(rawWorld, { x: col.x, y: col.y }) <= Math.max(col.width, 0.8)) {
          setSelected({ type: "column", id: col.id });
          setDrag({
            kind: "move-column",
            colId: col.id,
            offsetX: rawWorld.x - col.x,
            offsetY: rawWorld.y - col.y,
            snapshotTaken: false,
          });
          return;
        }
      }

      // 5. Doors & Windows
      for (const d of plan.doors.filter((x) => x.floorId === activeFloor.id)) {
        const w = floorWalls.find((wl) => wl.id === d.wallId);
        if (!w) continue;
        const cx = w.start.x + (w.end.x - w.start.x) * d.positionAlongWall;
        const cy = w.start.y + (w.end.y - w.start.y) * d.positionAlongWall;
        if (distance2D(rawWorld, { x: cx, y: cy }) <= Math.max(d.width * 0.6, 1.0)) {
          setSelected({ type: "door", id: d.id });
          setDrag({
            kind: "move-door",
            doorId: d.id,
            wallId: w.id,
            snapshotTaken: false,
          });
          return;
        }
      }

      for (const win of plan.windows.filter((x) => x.floorId === activeFloor.id)) {
        const w = floorWalls.find((wl) => wl.id === win.wallId);
        if (!w) continue;
        const cx = w.start.x + (w.end.x - w.start.x) * win.positionAlongWall;
        const cy = w.start.y + (w.end.y - w.start.y) * win.positionAlongWall;
        if (distance2D(rawWorld, { x: cx, y: cy }) <= Math.max(win.width * 0.6, 1.0)) {
          setSelected({ type: "window", id: win.id });
          setDrag({
            kind: "move-window",
            windowId: win.id,
            wallId: w.id,
            snapshotTaken: false,
          });
          return;
        }
      }

      // 6. Walls (only if clicking closely on wall edge, unless inside a room that wasn't prioritized)
      const nearWall = findNearestWall(rawWorld);
      if (nearWall && nearWall.dist <= Math.max(0.45, 7 / pxPerUnit)) {
        setSelected({ type: "wall", id: nearWall.wall.id });
        return;
      }

      // 7. Rooms -> Select & enable instant drag-to-move entire room!
      const hitRoom = findRoomAt(rawWorld);
      if (hitRoom) {
        setSelected({ type: "room", id: hitRoom.id });
        if (!hitRoom.locked) {
          setDrag({
            kind: "move-room",
            roomId: hitRoom.id,
            lastWorld: snapPoint(rawWorld),
            snapshotTaken: false,
          });
        }
        return;
      }

      setSelected(null);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!plan || !activeFloor) return;
    const rawWorld = screenToWorld(e.clientX, e.clientY);
    const snapped = snapPoint(
      rawWorld,
      activeTool === "wall"
        ? wallDraftStart
        : activeTool === "poly-room"
        ? polyDraft[polyDraft.length - 1] ?? null
        : null
    );
    setHoverWorld(snapped);

    if (!drag) return;

    if (drag.kind === "pan") {
      setPan({
        x: drag.origPanX + (e.clientX - drag.startClientX),
        y: drag.origPanY + (e.clientY - drag.startClientY),
      });
      return;
    }

    if (drag.kind === "draw-rect-room") {
      setDrag({ ...drag, current: snapped });
      return;
    }

    if (drag.kind === "move-room") {
      const dx = snapped.x - drag.lastWorld.x;
      const dy = snapped.y - drag.lastWorld.y;
      if (Math.abs(dx) > 0.001 || Math.abs(dy) > 0.001) {
        if (!drag.snapshotTaken) {
          pushSnapshot();
        }
        moveRoom(drag.roomId, dx, dy, false);
        setDrag({ ...drag, lastWorld: snapped, snapshotTaken: true });
      }
      return;
    }

    if (drag.kind === "move-wall-end") {
      const wall = floorWalls.find((w) => w.id === drag.wallId);
      if (!wall) return;
      const other = drag.endKey === "start" ? wall.end : wall.start;
      const nextPt = snapPoint(rawWorld, other);
      if (!drag.snapshotTaken) pushSnapshot();
      updateWall(
        wall.id,
        drag.endKey === "start" ? { start: nextPt } : { end: nextPt },
        false
      );
      if (!drag.snapshotTaken) setDrag({ ...drag, snapshotTaken: true });
      return;
    }

    if (drag.kind === "move-door") {
      const wall = floorWalls.find((w) => w.id === drag.wallId);
      if (!wall) return;
      const proj = projectPointToSegment(rawWorld, wall.start, wall.end);
      if (!drag.snapshotTaken) pushSnapshot();
      updateDoor(
        drag.doorId,
        { positionAlongWall: Number(Math.max(0.08, Math.min(0.92, proj.t)).toFixed(3)) },
        false
      );
      if (!drag.snapshotTaken) setDrag({ ...drag, snapshotTaken: true });
      return;
    }

    if (drag.kind === "move-window") {
      const wall = floorWalls.find((w) => w.id === drag.wallId);
      if (!wall) return;
      const proj = projectPointToSegment(rawWorld, wall.start, wall.end);
      if (!drag.snapshotTaken) pushSnapshot();
      updateWindow(
        drag.windowId,
        { positionAlongWall: Number(Math.max(0.08, Math.min(0.92, proj.t)).toFixed(3)) },
        false
      );
      if (!drag.snapshotTaken) setDrag({ ...drag, snapshotTaken: true });
      return;
    }

    if (drag.kind === "move-furniture") {
      const target = snapPoint({
        x: rawWorld.x - drag.offsetX,
        y: rawWorld.y - drag.offsetY,
      });
      if (!drag.snapshotTaken) pushSnapshot();
      const room = findRoomAt(target);
      updateFurniture(
        drag.itemId,
        { x: target.x, y: target.y, roomId: room?.id },
        false
      );
      if (!drag.snapshotTaken) setDrag({ ...drag, snapshotTaken: true });
      return;
    }

    if (drag.kind === "move-staircase") {
      const target = snapPoint({
        x: rawWorld.x - drag.offsetX,
        y: rawWorld.y - drag.offsetY,
      });
      if (!drag.snapshotTaken) pushSnapshot();
      updateStaircase(drag.stairId, { x: target.x, y: target.y }, false);
      if (!drag.snapshotTaken) setDrag({ ...drag, snapshotTaken: true });
      return;
    }

    if (drag.kind === "move-column") {
      const target = snapPoint({
        x: rawWorld.x - drag.offsetX,
        y: rawWorld.y - drag.offsetY,
      });
      if (!drag.snapshotTaken) pushSnapshot();
      updateColumn(drag.colId, { x: target.x, y: target.y }, false);
      if (!drag.snapshotTaken) setDrag({ ...drag, snapshotTaken: true });
    }
  };

  const handlePointerUp = () => {
    if (drag?.kind === "draw-rect-room" && activeFloor) {
      const minX = Math.min(drag.start.x, drag.current.x);
      const minY = Math.min(drag.start.y, drag.current.y);
      const width = Math.abs(drag.current.x - drag.start.x);
      const length = Math.abs(drag.current.y - drag.start.y);
      if (width >= 1 && length >= 1) {
        const roomId = addRectRoom(activeFloor.id, {
          name: `Room ${activeFloor.rooms.length + 1}`,
          type: "custom",
          x: minX,
          y: minY,
          width,
          length,
          createWalls: true,
        });
        if (roomId) setSelected({ type: "room", id: roomId });
        setActiveTool("select");
      }
    }
    setDrag(null);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const nextPx = Math.max(4, Math.min(60, pxPerUnit * factor));
    const ratio = nextPx / pxPerUnit;
    setPan({
      x: mx - (mx - pan.x) * ratio,
      y: my - (my - pan.y) * ratio,
    });
    setPxPerUnit(nextPx);
  };

  // Render 2D Architectural Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !plan || !activeFloor) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size.width * dpr;
    canvas.height = size.height * dpr;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = "#080D1A";
    ctx.fillRect(0, 0, size.width, size.height);

    const toScreen = (p: Point2D) => ({
      x: pan.x + p.x * pxPerUnit,
      y: pan.y + p.y * pxPerUnit,
    });

    // Grid
    if (showGrid) {
      const step = Math.max(0.5, gridSize);
      const majorEvery = 5;
      const startX = Math.floor(-pan.x / pxPerUnit / step) * step;
      const endX = Math.ceil((size.width - pan.x) / pxPerUnit / step) * step;
      const startY = Math.floor(-pan.y / pxPerUnit / step) * step;
      const endY = Math.ceil((size.height - pan.y) / pxPerUnit / step) * step;

      for (let gx = startX; gx <= endX; gx += step) {
        const sx = pan.x + gx * pxPerUnit;
        const isMajor = Math.abs(Math.round(gx / step) % majorEvery) === 0;
        ctx.strokeStyle = isMajor
          ? "rgba(56, 189, 248, 0.14)"
          : "rgba(56, 189, 248, 0.045)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, size.height);
        ctx.stroke();
      }
      for (let gy = startY; gy <= endY; gy += step) {
        const sy = pan.y + gy * pxPerUnit;
        const isMajor = Math.abs(Math.round(gy / step) % majorEvery) === 0;
        ctx.strokeStyle = isMajor
          ? "rgba(56, 189, 248, 0.14)"
          : "rgba(56, 189, 248, 0.045)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(size.width, sy);
        ctx.stroke();
      }
    }

    // Plot Boundary
    const plotTL = toScreen({ x: 0, y: 0 });
    const plotW = plan.metadata.plotWidth * pxPerUnit;
    const plotL = plan.metadata.plotLength * pxPerUnit;
    ctx.strokeStyle = "rgba(34, 211, 238, 0.45)";
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(plotTL.x, plotTL.y, plotW, plotL);
    ctx.setLineDash([]);

    ctx.fillStyle = "rgba(34, 211, 238, 0.55)";
    ctx.font = "11px ui-monospace, monospace";
    ctx.fillText(
      `PLOT ${plan.metadata.plotWidth} × ${plan.metadata.plotLength} ${plan.metadata.measurementUnit}`,
      plotTL.x + 6,
      plotTL.y - 8
    );

    // Ghost Reference Layer (lower/other floors)
    if (showReferenceFloors && plan.floors.length > 1) {
      for (const fl of plan.floors) {
        if (fl.id === activeFloor.id || !fl.visible) continue;
        ctx.strokeStyle = "rgba(148, 163, 184, 0.18)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        for (const w of plan.walls.filter((x) => x.floorId === fl.id)) {
          const a = toScreen(w.start);
          const b = toScreen(w.end);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }
    }

    // Rooms
    for (const room of activeFloor.rooms) {
      if (room.visible === false || room.polygon2D.length < 3) continue;
      const isSelected = selected?.type === "room" && selected.id === room.id;

      ctx.beginPath();
      room.polygon2D.forEach((pt, idx) => {
        const sp = toScreen(pt);
        if (idx === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      ctx.closePath();

      ctx.fillStyle = isSelected
        ? "rgba(0, 210, 255, 0.18)"
        : room.type === "balcony"
        ? "rgba(245, 158, 11, 0.08)"
        : "rgba(59, 130, 246, 0.09)";
      ctx.fill();

      ctx.strokeStyle = isSelected ? "#00D2FF" : "rgba(59, 130, 246, 0.38)";
      ctx.lineWidth = isSelected ? 2.2 : 1;
      ctx.stroke();

      // Room Label & Area
      if (showLabels) {
        const b = calculatePolygonBounds(room.polygon2D);
        const center = toScreen({ x: b.centerX, y: b.centerY });
        ctx.textAlign = "center";
        ctx.fillStyle = isSelected ? "#00D2FF" : "#E2E8F0";
        ctx.font = "600 12px Inter, system-ui, sans-serif";
        ctx.fillText(room.name, center.x, center.y - 4);

        ctx.fillStyle = "#94A3B8";
        ctx.font = "11px ui-monospace, monospace";
        ctx.fillText(
          `${formatArea(room.area, plan.metadata.measurementUnit)}`,
          center.x,
          center.y + 12
        );
        if (showMeasurements) {
          ctx.fillStyle = "rgba(148, 163, 184, 0.75)";
          ctx.font = "10px ui-monospace, monospace";
          ctx.fillText(
            `${room.dimensions.width.toFixed(1)} × ${room.dimensions.length.toFixed(1)} ${plan.metadata.measurementUnit}`,
            center.x,
            center.y + 25
          );
        }
        ctx.textAlign = "start";
      }

      // Move handle indicator for selected room
      if (isSelected) {
        const b = calculatePolygonBounds(room.polygon2D);
        const c = toScreen({ x: b.centerX, y: b.centerY });
        ctx.fillStyle = "rgba(0, 210, 255, 0.9)";
        ctx.beginPath();
        ctx.arc(c.x, c.y - 22, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Walls
    for (const wall of floorWalls) {
      if (wall.visible === false) continue;
      const a = toScreen(wall.start);
      const b = toScreen(wall.end);
      const isSelected = selected?.type === "wall" && selected.id === wall.id;
      const thickPx = Math.max(3, wall.thickness * pxPerUnit);

      ctx.strokeStyle = isSelected
        ? "#00D2FF"
        : wall.isExterior
        ? "#E2E8F0"
        : "#94A3B8";
      ctx.lineWidth = thickPx;
      ctx.lineCap = "square";
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Wall length dimension annotation
      if (showMeasurements && distance2D(wall.start, wall.end) > 1.5) {
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const len = distance2D(wall.start, wall.end);
        ctx.fillStyle = isSelected ? "#00D2FF" : "rgba(203, 213, 225, 0.75)";
        ctx.font = "10px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.fillText(
          formatLength(len, plan.metadata.measurementUnit),
          mx,
          my - thickPx * 0.7 - 4
        );
        ctx.textAlign = "start";
      }

      if (isSelected) {
        for (const ep of [a, b]) {
          ctx.fillStyle = "#00D2FF";
          ctx.strokeStyle = "#040812";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(ep.x, ep.y, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    // Doors (cutout + architectural swing arc)
    for (const door of plan.doors.filter((d) => d.floorId === activeFloor.id)) {
      const w = floorWalls.find((wl) => wl.id === door.wallId);
      if (!w) continue;
      const dx = w.end.x - w.start.x;
      const dy = w.end.y - w.start.y;
      const angle = Math.atan2(dy, dx);
      const cx = w.start.x + dx * door.positionAlongWall;
      const cy = w.start.y + dy * door.positionAlongWall;
      const sc = toScreen({ x: cx, y: cy });
      const wPx = door.width * pxPerUnit;
      const isSelected = selected?.type === "door" && selected.id === door.id;

      ctx.save();
      ctx.translate(sc.x, sc.y);
      ctx.rotate(angle);

      // Clear wall gap
      ctx.fillStyle = "#080D1A";
      ctx.fillRect(-wPx / 2, -Math.max(4, w.thickness * pxPerUnit) / 2 - 1, wPx, Math.max(4, w.thickness * pxPerUnit) + 2);

      ctx.strokeStyle = isSelected ? "#00D2FF" : "#F59E0B";
      ctx.lineWidth = 2;

      if (door.doorType === "sliding") {
        ctx.strokeRect(-wPx / 2, -2, wPx * 0.55, 4);
        ctx.strokeRect(-wPx * 0.05, -2, wPx * 0.55, 4);
      } else if (door.doorType === "arch") {
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(-wPx / 2, 0);
        ctx.lineTo(wPx / 2, 0);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        const dir = door.swingInward ? 1 : -1;
        const hingeX = door.swingDirection === "left" ? -wPx / 2 : wPx / 2;
        ctx.beginPath();
        ctx.moveTo(hingeX, 0);
        ctx.lineTo(hingeX, dir * wPx);
        ctx.stroke();

        ctx.strokeStyle = isSelected
          ? "rgba(0, 210, 255, 0.7)"
          : "rgba(245, 158, 11, 0.45)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        if (door.swingDirection === "left") {
          ctx.arc(
            hingeX,
            0,
            wPx,
            dir > 0 ? 0 : -Math.PI / 2,
            dir > 0 ? Math.PI / 2 : 0
          );
        } else {
          ctx.arc(
            hingeX,
            0,
            wPx,
            dir > 0 ? Math.PI / 2 : Math.PI,
            dir > 0 ? Math.PI : (3 * Math.PI) / 2
          );
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // Windows
    for (const win of plan.windows.filter((x) => x.floorId === activeFloor.id)) {
      const w = floorWalls.find((wl) => wl.id === win.wallId);
      if (!w) continue;
      const dx = w.end.x - w.start.x;
      const dy = w.end.y - w.start.y;
      const angle = Math.atan2(dy, dx);
      const cx = w.start.x + dx * win.positionAlongWall;
      const cy = w.start.y + dy * win.positionAlongWall;
      const sc = toScreen({ x: cx, y: cy });
      const wPx = win.width * pxPerUnit;
      const isSelected = selected?.type === "window" && selected.id === win.id;

      ctx.save();
      ctx.translate(sc.x, sc.y);
      ctx.rotate(angle);
      ctx.fillStyle = "#080D1A";
      ctx.fillRect(-wPx / 2, -4, wPx, 8);
      ctx.strokeStyle = isSelected ? "#00D2FF" : "#38BDF8";
      ctx.lineWidth = 2;
      ctx.strokeRect(-wPx / 2, -3, wPx, 6);
      ctx.beginPath();
      ctx.moveTo(-wPx / 2, 0);
      ctx.lineTo(wPx / 2, 0);
      ctx.stroke();
      ctx.restore();
    }

    // Columns
    for (const col of plan.columns.filter((c) => c.floorId === activeFloor.id)) {
      const sc = toScreen({ x: col.x, y: col.y });
      const cw = col.width * pxPerUnit;
      const cd = col.depth * pxPerUnit;
      const isSelected = selected?.type === "column" && selected.id === col.id;
      ctx.fillStyle = isSelected ? "#00D2FF" : "#CBD5E1";
      if (col.shape === "circular") {
        ctx.beginPath();
        ctx.arc(sc.x, sc.y, cw / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(sc.x - cw / 2, sc.y - cd / 2, cw, cd);
      }
    }

    // Staircases
    for (const st of plan.staircases.filter((s) => s.floorId === activeFloor.id)) {
      const sc = toScreen({ x: st.x, y: st.y });
      const wPx = st.width * pxPerUnit;
      const runPx = st.totalRun * pxPerUnit;
      const isSelected =
        selected?.type === "staircase" && selected.id === st.id;

      ctx.save();
      ctx.translate(sc.x, sc.y);
      ctx.rotate((st.rotation * Math.PI) / 180);

      ctx.fillStyle = isSelected
        ? "rgba(0, 210, 255, 0.2)"
        : "rgba(251, 191, 36, 0.14)";
      ctx.strokeStyle = isSelected ? "#00D2FF" : "#FBBF24";
      ctx.lineWidth = 1.8;

      if (st.type === "spiral") {
        const r = Math.max(wPx, 18);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        for (let i = 0; i < Math.min(16, st.steps); i++) {
          const a = (i / Math.min(16, st.steps)) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          ctx.stroke();
        }
      } else {
        ctx.fillRect(-wPx / 2, -runPx / 2, wPx, runPx);
        ctx.strokeRect(-wPx / 2, -runPx / 2, wPx, runPx);
        const treadStep = runPx / Math.max(2, st.steps);
        for (let i = 1; i < st.steps; i++) {
          const y = -runPx / 2 + i * treadStep;
          ctx.beginPath();
          ctx.moveTo(-wPx / 2, y);
          ctx.lineTo(wPx / 2, y);
          ctx.stroke();
        }
        // Direction arrow
        ctx.beginPath();
        ctx.moveTo(0, runPx / 2 - 6);
        ctx.lineTo(0, -runPx / 2 + 6);
        ctx.lineTo(-5, -runPx / 2 + 14);
        ctx.moveTo(0, -runPx / 2 + 6);
        ctx.lineTo(5, -runPx / 2 + 14);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Furniture
    if (showFurniture) {
      for (const f of plan.furnitureItems.filter(
        (x) => x.floorId === activeFloor.id
      )) {
        const sc = toScreen({ x: f.x, y: f.y });
        const fw = f.width * pxPerUnit;
        const fd = f.depth * pxPerUnit;
        const isSelected =
          selected?.type === "furniture" && selected.id === f.id;

        ctx.save();
        ctx.translate(sc.x, sc.y);
        ctx.rotate((f.rotation * Math.PI) / 180);
        ctx.fillStyle = isSelected
          ? "rgba(0, 210, 255, 0.32)"
          : "rgba(148, 163, 184, 0.25)";
        ctx.strokeStyle = isSelected ? "#00D2FF" : "#94A3B8";
        ctx.lineWidth = isSelected ? 2 : 1.2;
        ctx.fillRect(-fw / 2, -fd / 2, fw, fd);
        ctx.strokeRect(-fw / 2, -fd / 2, fw, fd);
        if (fw > 26) {
          ctx.fillStyle = "#CBD5E1";
          ctx.font = "9px Inter, system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(f.name.slice(0, 12), 0, 3);
        }
        ctx.restore();
      }
    }

    // Active Wall Draft Preview
    if (activeTool === "wall" && wallDraftStart && hoverWorld) {
      const a = toScreen(wallDraftStart);
      const b = toScreen(hoverWorld);
      ctx.strokeStyle = "#00D2FF";
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);

      const len = distance2D(wallDraftStart, hoverWorld);
      ctx.fillStyle = "#00D2FF";
      ctx.font = "600 12px ui-monospace, monospace";
      ctx.fillText(
        formatLength(len, plan.metadata.measurementUnit),
        (a.x + b.x) / 2 + 8,
        (a.y + b.y) / 2 - 8
      );
    }

    // Active Rectangle Room Preview
    if (drag?.kind === "draw-rect-room") {
      const a = toScreen(drag.start);
      const b = toScreen(drag.current);
      const x = Math.min(a.x, b.x);
      const y = Math.min(a.y, b.y);
      const w = Math.abs(b.x - a.x);
      const h = Math.abs(b.y - a.y);
      ctx.fillStyle = "rgba(0, 210, 255, 0.16)";
      ctx.strokeStyle = "#00D2FF";
      ctx.lineWidth = 2;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);

      const rw = Math.abs(drag.current.x - drag.start.x);
      const rl = Math.abs(drag.current.y - drag.start.y);
      ctx.fillStyle = "#00D2FF";
      ctx.font = "600 12px ui-monospace, monospace";
      ctx.fillText(
        `${rw.toFixed(1)} × ${rl.toFixed(1)} ${plan.metadata.measurementUnit}`,
        x + 8,
        y + 20
      );
    }

    // Active Polygon Room Draft
    if (activeTool === "poly-room" && polyDraft.length > 0) {
      ctx.strokeStyle = "#00D2FF";
      ctx.lineWidth = 2;
      ctx.beginPath();
      polyDraft.forEach((p, idx) => {
        const sp = toScreen(p);
        if (idx === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      if (hoverWorld) {
        const hp = toScreen(hoverWorld);
        ctx.lineTo(hp.x, hp.y);
      }
      ctx.stroke();
      for (const p of polyDraft) {
        const sp = toScreen(p);
        ctx.fillStyle = "#00D2FF";
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Measurement Tool Overlay
    if (measurePoints) {
      const endPt = measurePoints.end ?? hoverWorld;
      if (endPt) {
        const a = toScreen(measurePoints.start);
        const b = toScreen(endPt);
        ctx.strokeStyle = "#22C55E";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);

        const dist = distance2D(measurePoints.start, endPt);
        ctx.fillStyle = "#22C55E";
        ctx.font = "600 12px ui-monospace, monospace";
        ctx.fillText(
          formatLength(dist, plan.metadata.measurementUnit),
          (a.x + b.x) / 2 + 8,
          (a.y + b.y) / 2 - 8
        );
      }
    }

    // Hover cursor indicator
    if (hoverWorld) {
      const hp = toScreen(hoverWorld);
      ctx.strokeStyle = "rgba(0, 210, 255, 0.5)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(hp.x, hp.y, 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }, [
    activeFloor,
    activeTool,
    canvasRef,
    drag,
    floorWalls,
    gridSize,
    hoverWorld,
    measurePoints,
    pan,
    plan,
    polyDraft,
    pxPerUnit,
    selected,
    showFurniture,
    showGrid,
    showLabels,
    showMeasurements,
    showReferenceFloors,
    size,
    wallDraftStart,
  ]);

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden bg-[#080D1A] select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      <canvas
        ref={canvasRef}
        className={`h-full w-full block ${
          activeTool === "pan" || spaceDown
            ? "cursor-grab active:cursor-grabbing"
            : activeTool === "select"
            ? "cursor-default"
            : "cursor-crosshair"
        }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onWheel={handleWheel}
      />

      {/* Pending Furniture Banner */}
      {pendingFurniture && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-cyan-400/50 bg-slate-950/90 px-4 py-1.5 text-xs font-medium text-cyan-300 shadow-lg backdrop-blur">
          Click anywhere on the 2D floor plan to place{" "}
          <span className="font-semibold text-white">
            {getCatalogItem(pendingFurniture.catalogId).name}
          </span>{" "}
          (Esc to cancel)
        </div>
      )}

      {/* Room Moving Hint when a room is selected */}
      {selected?.type === "room" && activeTool === "select" && (
        <div className="absolute top-3 left-3 flex items-center gap-2 rounded-lg border border-cyan-500/30 bg-slate-950/85 px-3 py-1.5 text-xs text-cyan-200 backdrop-blur">
          <Move className="h-3.5 w-3.5 text-cyan-400" />
          <span>Drag room interior to move entire room + walls + furniture</span>
        </div>
      )}

      {/* Bottom-right Zoom & Compass HUD */}
      <div className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950/85 p-1 text-slate-300 backdrop-blur">
        <div className="flex items-center gap-1 px-2 text-[11px] font-mono text-cyan-300">
          <Compass className="h-3.5 w-3.5" />
          <span>N</span>
        </div>
        <button
          type="button"
          onClick={() => setPxPerUnit((p) => Math.min(60, p * 1.2))}
          className="rounded p-1.5 hover:bg-slate-800"
          title="Zoom In"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setPxPerUnit((p) => Math.max(4, p * 0.83))}
          className="rounded p-1.5 hover:bg-slate-800"
          title="Zoom Out"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={fitToPlot}
          className="rounded p-1.5 hover:bg-slate-800"
          title="Fit to Plot"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Bottom-left Coordinate Readout */}
      {hoverWorld && plan && (
        <div className="absolute bottom-3 left-3 rounded-md border border-slate-800 bg-slate-950/85 px-2.5 py-1 font-mono text-[11px] text-slate-300 backdrop-blur">
          X: {hoverWorld.x.toFixed(1)} {plan.metadata.measurementUnit} &nbsp;|&nbsp; Y:{" "}
          {hoverWorld.y.toFixed(1)} {plan.metadata.measurementUnit}
        </div>
      )}
    </div>
  );
}
