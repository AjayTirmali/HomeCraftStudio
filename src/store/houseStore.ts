"use client";

import { create } from "zustand";
import type {
  Column,
  Door,
  ExteriorConfiguration,
  Floor,
  FurnitureItem,
  HousePlan,
  Point2D,
  Room,
  RoomType,
  Staircase,
  Wall,
  WindowOpening,
} from "@/types/architecture";
import {
  calculatePolygonArea,
  calculatePolygonBounds,
  createRectPolygon,
  isPointInPolygon,
} from "@/lib/geometry/polygon";
import { defaultSlabThickness, defaultWallThickness } from "@/lib/geometry/units";

const MAX_HISTORY = 50;

function clonePlan(plan: HousePlan): HousePlan {
  return JSON.parse(JSON.stringify(plan)) as HousePlan;
}

function recalcTotalArea(floors: Floor[]): number {
  const total = floors.reduce(
    (sum, f) =>
      sum + f.rooms.reduce((rs, r) => rs + calculatePolygonArea(r.polygon2D), 0),
    0
  );
  return Number(total.toFixed(2));
}

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

interface HouseStoreState {
  plan: HousePlan | null;
  historyPast: HousePlan[];
  historyFuture: HousePlan[];
  isDirty: boolean;
  lastSavedAt: string | null;
  saveStatus: "saved" | "saving" | "unsaved" | "error";

  setPlan: (plan: HousePlan, markClean?: boolean) => void;
  markSaved: () => void;
  setSaveStatus: (status: HouseStoreState["saveStatus"]) => void;

  undo: () => void;
  redo: () => void;

  updateProjectMeta: (
    patch: Partial<HousePlan["metadata"]> & { name?: string }
  ) => void;

  // Floor operations
  addFloor: (name?: string) => string | null;
  duplicateFloor: (floorId: string) => string | null;
  removeFloor: (floorId: string) => void;
  updateFloor: (floorId: string, patch: Partial<Floor>) => void;

  // Room operations (Create, Move, Resize, Rotate, Update, Delete)
  addRectRoom: (
    floorId: string,
    opts: {
      name: string;
      type: RoomType;
      x: number;
      y: number;
      width: number;
      length: number;
      createWalls?: boolean;
    }
  ) => string | null;
  addPolygonRoom: (
    floorId: string,
    opts: {
      name: string;
      type: RoomType;
      polygon2D: Point2D[];
      createWalls?: boolean;
    }
  ) => string | null;
  moveRoom: (roomId: string, dx: number, dy: number, recordHistory?: boolean) => void;
  pushSnapshot: () => void;
  resizeRoom: (roomId: string, newWidth: number, newLength: number) => void;
  rotateRoom: (roomId: string, angleDeg: number) => void;
  updateRoom: (roomId: string, patch: Partial<Room>) => void;
  deleteRoom: (roomId: string) => void;

  // Wall operations
  addWall: (
    floorId: string,
    start: Point2D,
    end: Point2D,
    opts?: Partial<Wall>
  ) => string | null;
  updateWall: (wallId: string, patch: Partial<Wall>, recordHistory?: boolean) => void;
  deleteWall: (wallId: string) => void;

  // Door & Window operations
  addDoor: (door: Omit<Door, "id">) => string | null;
  updateDoor: (doorId: string, patch: Partial<Door>, recordHistory?: boolean) => void;
  deleteDoor: (doorId: string) => void;

  addWindow: (win: Omit<WindowOpening, "id">) => string | null;
  updateWindow: (
    windowId: string,
    patch: Partial<WindowOpening>,
    recordHistory?: boolean
  ) => void;
  deleteWindow: (windowId: string) => void;

  // Column operations
  addColumn: (col: Omit<Column, "id">) => string | null;
  updateColumn: (
    colId: string,
    patch: Partial<Column>,
    recordHistory?: boolean
  ) => void;
  deleteColumn: (colId: string) => void;

  // Staircase operations
  addStaircase: (stair: Omit<Staircase, "id">) => string | null;
  updateStaircase: (
    stairId: string,
    patch: Partial<Staircase>,
    recordHistory?: boolean
  ) => void;
  deleteStaircase: (stairId: string) => void;

  // Furniture operations
  addFurniture: (item: Omit<FurnitureItem, "id">) => string | null;
  duplicateFurniture: (itemId: string) => string | null;
  updateFurniture: (
    itemId: string,
    patch: Partial<FurnitureItem>,
    recordHistory?: boolean
  ) => void;
  deleteFurniture: (itemId: string) => void;

  // Exterior
  updateExterior: (patch: Partial<ExteriorConfiguration>) => void;
}

export const useHouseStore = create<HouseStoreState>((set, get) => {
  const commit = (
    updater: (draft: HousePlan) => void,
    recordHistory = true
  ) => {
    const current = get().plan;
    if (!current) return;
    const next = clonePlan(current);
    updater(next);
    next.metadata.totalArea = recalcTotalArea(next.floors);
    next.metadata.totalFloors = next.floors.length;
    next.metadata.updatedAt = new Date().toISOString();

    set((state) => ({
      plan: next,
      isDirty: true,
      saveStatus: "unsaved",
      historyPast: recordHistory
        ? [...state.historyPast.slice(-(MAX_HISTORY - 1)), current]
        : state.historyPast,
      historyFuture: recordHistory ? [] : state.historyFuture,
    }));
  };

  return {
    plan: null,
    historyPast: [],
    historyFuture: [],
    isDirty: false,
    lastSavedAt: null,
    saveStatus: "saved",

    setPlan: (plan, markClean = true) =>
      set({
        plan: clonePlan(plan),
        historyPast: [],
        historyFuture: [],
        isDirty: !markClean,
        saveStatus: markClean ? "saved" : "unsaved",
        lastSavedAt: markClean ? new Date().toISOString() : get().lastSavedAt,
      }),

    markSaved: () =>
      set({
        isDirty: false,
        saveStatus: "saved",
        lastSavedAt: new Date().toISOString(),
      }),

    setSaveStatus: (saveStatus) => set({ saveStatus }),

    pushSnapshot: () => {
      const current = get().plan;
      if (!current) return;
      set((state) => ({
        historyPast: [
          ...state.historyPast.slice(-(MAX_HISTORY - 1)),
          clonePlan(current),
        ],
        historyFuture: [],
      }));
    },

    undo: () => {
      const { historyPast, plan, historyFuture } = get();
      if (!plan || historyPast.length === 0) return;
      const previous = historyPast[historyPast.length - 1];
      set({
        plan: previous,
        historyPast: historyPast.slice(0, -1),
        historyFuture: [plan, ...historyFuture.slice(0, MAX_HISTORY - 1)],
        isDirty: true,
        saveStatus: "unsaved",
      });
    },

    redo: () => {
      const { historyPast, plan, historyFuture } = get();
      if (!plan || historyFuture.length === 0) return;
      const next = historyFuture[0];
      set({
        plan: next,
        historyPast: [...historyPast, plan],
        historyFuture: historyFuture.slice(1),
        isDirty: true,
        saveStatus: "unsaved",
      });
    },

    updateProjectMeta: (patch) =>
      commit((draft) => {
        if (patch.name !== undefined) {
          draft.name = patch.name;
        }
        const { name: _omit, ...metaPatch } = patch;
        void _omit;
        draft.metadata = { ...draft.metadata, ...metaPatch };
      }),

    addFloor: (name) => {
      const current = get().plan;
      if (!current) return null;
      const newId = uid("floor");
      commit((draft) => {
        const sorted = [...draft.floors].sort(
          (a, b) => a.levelIndex - b.levelIndex
        );
        const top = sorted[sorted.length - 1];
        const levelIndex = top ? top.levelIndex + 1 : 0;
        const elevation = top
          ? Number((top.elevation + top.floorToFloorHeight).toFixed(2))
          : 0;
        const slabT = defaultSlabThickness(draft.metadata.measurementUnit);
        const h = draft.metadata.ceilingHeight;

        draft.floors.push({
          id: newId,
          name: name || `Level ${levelIndex + 1}`,
          levelIndex,
          elevation,
          floorToFloorHeight: Number((h + slabT).toFixed(2)),
          floorThickness: slabT,
          visible: true,
          locked: false,
          rooms: [],
        });
      });
      return newId;
    },

    duplicateFloor: (floorId) => {
      const current = get().plan;
      if (!current) return null;
      const source = current.floors.find((f) => f.id === floorId);
      if (!source) return null;
      const newFloorId = uid("floor");

      commit((draft) => {
        const sorted = [...draft.floors].sort(
          (a, b) => a.levelIndex - b.levelIndex
        );
        const top = sorted[sorted.length - 1];
        const levelIndex = top.levelIndex + 1;
        const elevation = Number(
          (top.elevation + top.floorToFloorHeight).toFixed(2)
        );

        const roomIdMap = new Map<string, string>();
        const wallIdMap = new Map<string, string>();

        const newRooms: Room[] = source.rooms.map((r) => {
          const rid = uid("room");
          roomIdMap.set(r.id, rid);
          return {
            ...r,
            id: rid,
            floorId: newFloorId,
            wallIds: [],
          };
        });

        const sourceWalls = draft.walls.filter((w) => w.floorId === floorId);
        const newWalls: Wall[] = sourceWalls.map((w) => {
          const wid = uid("wall");
          wallIdMap.set(w.id, wid);
          return {
            ...w,
            id: wid,
            floorId: newFloorId,
            roomId: w.roomId ? roomIdMap.get(w.roomId) : undefined,
          };
        });

        // Link wallIds back to cloned rooms
        for (const nr of newRooms) {
          nr.wallIds = newWalls
            .filter((w) => w.roomId === nr.id)
            .map((w) => w.id);
        }

        const newDoors = draft.doors
          .filter((d) => d.floorId === floorId)
          .map((d) => ({
            ...d,
            id: uid("door"),
            floorId: newFloorId,
            wallId: wallIdMap.get(d.wallId) ?? d.wallId,
          }));

        const newWindows = draft.windows
          .filter((w) => w.floorId === floorId)
          .map((w) => ({
            ...w,
            id: uid("win"),
            floorId: newFloorId,
            wallId: wallIdMap.get(w.wallId) ?? w.wallId,
          }));

        const newFurniture = draft.furnitureItems
          .filter((f) => f.floorId === floorId)
          .map((f) => ({
            ...f,
            id: uid("furn"),
            floorId: newFloorId,
            roomId: f.roomId ? roomIdMap.get(f.roomId) : undefined,
          }));

        draft.floors.push({
          id: newFloorId,
          name: `${source.name} (Upper)`,
          levelIndex,
          elevation,
          floorToFloorHeight: source.floorToFloorHeight,
          floorThickness: source.floorThickness,
          visible: true,
          locked: false,
          rooms: newRooms,
        });

        draft.walls.push(...newWalls);
        draft.doors.push(...newDoors);
        draft.windows.push(...newWindows);
        draft.furnitureItems.push(...newFurniture);
      });

      return newFloorId;
    },

    removeFloor: (floorId) =>
      commit((draft) => {
        if (draft.floors.length <= 1) return;
        draft.floors = draft.floors.filter((f) => f.id !== floorId);
        draft.walls = draft.walls.filter((w) => w.floorId !== floorId);
        draft.doors = draft.doors.filter((d) => d.floorId !== floorId);
        draft.windows = draft.windows.filter((w) => w.floorId !== floorId);
        draft.columns = draft.columns.filter((c) => c.floorId !== floorId);
        draft.staircases = draft.staircases.filter(
          (s) => s.floorId !== floorId
        );
        draft.furnitureItems = draft.furnitureItems.filter(
          (f) => f.floorId !== floorId
        );
      }),

    updateFloor: (floorId, patch) =>
      commit((draft) => {
        const fl = draft.floors.find((f) => f.id === floorId);
        if (!fl) return;
        Object.assign(fl, patch);
      }),

    addRectRoom: (floorId, opts) => {
      const poly = createRectPolygon(opts.x, opts.y, opts.width, opts.length);
      return get().addPolygonRoom(floorId, {
        name: opts.name,
        type: opts.type,
        polygon2D: poly,
        createWalls: opts.createWalls ?? true,
      });
    },

    addPolygonRoom: (floorId, opts) => {
      const current = get().plan;
      if (!current) return null;
      const roomId = uid("room");

      commit((draft) => {
        const floor = draft.floors.find((f) => f.id === floorId);
        if (!floor) return;

        const bounds = calculatePolygonBounds(opts.polygon2D);
        const area = calculatePolygonArea(opts.polygon2D);
        const wallHeight =
          opts.type === "balcony"
            ? draft.metadata.measurementUnit === "ft"
              ? 3.5
              : 1.1
            : draft.metadata.ceilingHeight;
        const wallT = defaultWallThickness(draft.metadata.measurementUnit);

        const wallIds: string[] = [];
        if (opts.createWalls !== false) {
          for (let i = 0; i < opts.polygon2D.length; i++) {
            const start = opts.polygon2D[i];
            const end = opts.polygon2D[(i + 1) % opts.polygon2D.length];
            const wallId = uid("wall");
            wallIds.push(wallId);
            draft.walls.push({
              id: wallId,
              floorId,
              roomId,
              start: { ...start },
              end: { ...end },
              thickness: wallT,
              height: wallHeight,
              materialId: "wall-plaster-warm",
              interiorColor: "#F3EFEA",
              exteriorColor: draft.exterior.facadeColor || "#EAE6DF",
              isExterior: true,
            });
          }
        }

        floor.rooms.push({
          id: roomId,
          floorId,
          name: opts.name,
          type: opts.type,
          polygon2D: opts.polygon2D.map((p) => ({ ...p })),
          area: Number(area.toFixed(2)),
          wallHeight,
          dimensions: {
            width: Number(bounds.width.toFixed(2)),
            length: Number(bounds.length.toFixed(2)),
          },
          orientation: "South",
          floorMaterialId:
            opts.type === "bathroom" || opts.type === "toilet"
              ? "floor-porcelain-tile"
              : opts.type === "kitchen"
              ? "floor-marble"
              : opts.type === "balcony"
              ? "floor-terracotta"
              : "floor-oak",
          ceilingMaterialId: "ceiling-white",
          wallColor: "#F3EFEA",
          wallTextureId: "wall-plaster-warm",
          skirtingEnabled: opts.type !== "balcony",
          falseCeiling: false,
          ceilingFixture: opts.type === "balcony" ? "none" : "recessed",
          lightingIntensity: 1.1,
          wallIds,
          visible: true,
          locked: false,
        });
      });

      return roomId;
    },

    moveRoom: (roomId, dx, dy, recordHistory = false) =>
      commit((draft) => {
        for (const floor of draft.floors) {
          const room = floor.rooms.find((r) => r.id === roomId);
          if (!room || room.locked) continue;

          const oldPoly = room.polygon2D.map((p) => ({ ...p }));
          room.polygon2D = room.polygon2D.map((p) => ({
            x: Number((p.x + dx).toFixed(3)),
            y: Number((p.y + dy).toFixed(3)),
          }));

          // Move all walls owned by / linked to this room
          for (const w of draft.walls) {
            if (w.roomId === room.id || room.wallIds.includes(w.id)) {
              w.start = {
                x: Number((w.start.x + dx).toFixed(3)),
                y: Number((w.start.y + dy).toFixed(3)),
              };
              w.end = {
                x: Number((w.end.x + dx).toFixed(3)),
                y: Number((w.end.y + dy).toFixed(3)),
              };
            }
          }

          // Move furniture belonging to this room or residing inside its old polygon
          for (const f of draft.furnitureItems) {
            if (f.floorId !== floor.id) continue;
            if (
              f.roomId === room.id ||
              isPointInPolygon({ x: f.x, y: f.y }, oldPoly)
            ) {
              f.x = Number((f.x + dx).toFixed(3));
              f.y = Number((f.y + dy).toFixed(3));
            }
          }
          break;
        }
      }, recordHistory),

    resizeRoom: (roomId, newWidth, newLength) =>
      commit((draft) => {
        if (newWidth <= 0.5 || newLength <= 0.5) return;
        for (const floor of draft.floors) {
          const room = floor.rooms.find((r) => r.id === roomId);
          if (!room || room.locked) continue;
          const b = calculatePolygonBounds(room.polygon2D);
          if (b.width < 0.01 || b.length < 0.01) return;

          const sx = newWidth / b.width;
          const sy = newLength / b.length;

          const scalePoint = (p: Point2D): Point2D => ({
            x: Number((b.minX + (p.x - b.minX) * sx).toFixed(3)),
            y: Number((b.minY + (p.y - b.minY) * sy).toFixed(3)),
          });

          room.polygon2D = room.polygon2D.map(scalePoint);
          const nb = calculatePolygonBounds(room.polygon2D);
          room.dimensions = {
            width: Number(nb.width.toFixed(2)),
            length: Number(nb.length.toFixed(2)),
          };
          room.area = Number(calculatePolygonArea(room.polygon2D).toFixed(2));

          for (const w of draft.walls) {
            if (w.roomId === room.id || room.wallIds.includes(w.id)) {
              w.start = scalePoint(w.start);
              w.end = scalePoint(w.end);
            }
          }
          break;
        }
      }),

    rotateRoom: (roomId, angleDeg) =>
      commit((draft) => {
        const rad = (angleDeg * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        for (const floor of draft.floors) {
          const room = floor.rooms.find((r) => r.id === roomId);
          if (!room || room.locked) continue;
          const b = calculatePolygonBounds(room.polygon2D);
          const cx = b.centerX;
          const cy = b.centerY;

          const rotPoint = (p: Point2D): Point2D => {
            const dx = p.x - cx;
            const dy = p.y - cy;
            return {
              x: Number((cx + dx * cos - dy * sin).toFixed(3)),
              y: Number((cy + dx * sin + dy * cos).toFixed(3)),
            };
          };

          room.polygon2D = room.polygon2D.map(rotPoint);
          const nb = calculatePolygonBounds(room.polygon2D);
          room.dimensions = {
            width: Number(nb.width.toFixed(2)),
            length: Number(nb.length.toFixed(2)),
          };

          for (const w of draft.walls) {
            if (w.roomId === room.id || room.wallIds.includes(w.id)) {
              w.start = rotPoint(w.start);
              w.end = rotPoint(w.end);
            }
          }
          break;
        }
      }),

    updateRoom: (roomId, patch) =>
      commit((draft) => {
        for (const floor of draft.floors) {
          const room = floor.rooms.find((r) => r.id === roomId);
          if (!room) continue;
          Object.assign(room, patch);
          if (patch.polygon2D) {
            const nb = calculatePolygonBounds(room.polygon2D);
            room.dimensions = {
              width: Number(nb.width.toFixed(2)),
              length: Number(nb.length.toFixed(2)),
            };
            room.area = Number(calculatePolygonArea(room.polygon2D).toFixed(2));
          }
          if (patch.wallHeight !== undefined || patch.wallColor !== undefined) {
            for (const w of draft.walls) {
              if (w.roomId === room.id || room.wallIds.includes(w.id)) {
                if (patch.wallHeight !== undefined) w.height = patch.wallHeight;
                if (patch.wallColor !== undefined)
                  w.interiorColor = patch.wallColor;
              }
            }
          }
          break;
        }
      }),

    deleteRoom: (roomId) =>
      commit((draft) => {
        let removedWallIds: string[] = [];
        for (const floor of draft.floors) {
          const room = floor.rooms.find((r) => r.id === roomId);
          if (room) {
            removedWallIds = room.wallIds;
            floor.rooms = floor.rooms.filter((r) => r.id !== roomId);
          }
        }
        const wallSet = new Set(removedWallIds);
        draft.walls = draft.walls.filter(
          (w) => w.roomId !== roomId && !wallSet.has(w.id)
        );
        draft.doors = draft.doors.filter((d) => !wallSet.has(d.wallId));
        draft.windows = draft.windows.filter((w) => !wallSet.has(w.wallId));
        draft.furnitureItems = draft.furnitureItems.map((f) =>
          f.roomId === roomId ? { ...f, roomId: undefined } : f
        );
      }),

    addWall: (floorId, start, end, opts) => {
      const current = get().plan;
      if (!current) return null;
      const wallId = uid("wall");
      commit((draft) => {
        draft.walls.push({
          id: wallId,
          floorId,
          start: { ...start },
          end: { ...end },
          thickness:
            opts?.thickness ??
            defaultWallThickness(draft.metadata.measurementUnit),
          height: opts?.height ?? draft.metadata.ceilingHeight,
          materialId: opts?.materialId ?? "wall-plaster-warm",
          interiorColor: opts?.interiorColor ?? "#F3EFEA",
          exteriorColor:
            opts?.exteriorColor ?? draft.exterior.facadeColor ?? "#EAE6DF",
          isExterior: opts?.isExterior ?? false,
          roomId: opts?.roomId,
        });
      });
      return wallId;
    },

    updateWall: (wallId, patch, recordHistory = true) =>
      commit((draft) => {
        const w = draft.walls.find((x) => x.id === wallId);
        if (!w) return;
        Object.assign(w, patch);
      }, recordHistory),

    deleteWall: (wallId) =>
      commit((draft) => {
        draft.walls = draft.walls.filter((w) => w.id !== wallId);
        draft.doors = draft.doors.filter((d) => d.wallId !== wallId);
        draft.windows = draft.windows.filter((w) => w.wallId !== wallId);
      }),

    addDoor: (door) => {
      const id = uid("door");
      commit((draft) => {
        draft.doors.push({ ...door, id });
      });
      return id;
    },

    updateDoor: (doorId, patch, recordHistory = true) =>
      commit((draft) => {
        const d = draft.doors.find((x) => x.id === doorId);
        if (d) Object.assign(d, patch);
      }, recordHistory),

    deleteDoor: (doorId) =>
      commit((draft) => {
        draft.doors = draft.doors.filter((d) => d.id !== doorId);
      }),

    addWindow: (win) => {
      const id = uid("win");
      commit((draft) => {
        draft.windows.push({ ...win, id });
      });
      return id;
    },

    updateWindow: (windowId, patch, recordHistory = true) =>
      commit((draft) => {
        const w = draft.windows.find((x) => x.id === windowId);
        if (w) Object.assign(w, patch);
      }, recordHistory),

    deleteWindow: (windowId) =>
      commit((draft) => {
        draft.windows = draft.windows.filter((w) => w.id !== windowId);
      }),

    addColumn: (col) => {
      const id = uid("col");
      commit((draft) => {
        draft.columns.push({ ...col, id });
      });
      return id;
    },

    updateColumn: (colId, patch, recordHistory = true) =>
      commit((draft) => {
        const c = draft.columns.find((x) => x.id === colId);
        if (c) Object.assign(c, patch);
      }, recordHistory),

    deleteColumn: (colId) =>
      commit((draft) => {
        draft.columns = draft.columns.filter((c) => c.id !== colId);
      }),

    addStaircase: (stair) => {
      const id = uid("stair");
      commit((draft) => {
        draft.staircases.push({ ...stair, id });
      });
      return id;
    },

    updateStaircase: (stairId, patch, recordHistory = true) =>
      commit((draft) => {
        const s = draft.staircases.find((x) => x.id === stairId);
        if (!s) return;
        Object.assign(s, patch);
        // Auto-recompute riser/tread when steps/rise/run change
        if (
          patch.steps !== undefined ||
          patch.totalRise !== undefined ||
          patch.totalRun !== undefined
        ) {
          s.riserHeight = Number((s.totalRise / Math.max(1, s.steps)).toFixed(3));
          s.treadDepth = Number((s.totalRun / Math.max(1, s.steps)).toFixed(3));
        }
      }, recordHistory),

    deleteStaircase: (stairId) =>
      commit((draft) => {
        draft.staircases = draft.staircases.filter((s) => s.id !== stairId);
      }),

    addFurniture: (item) => {
      const id = uid("furn");
      commit((draft) => {
        draft.furnitureItems.push({ ...item, id });
      });
      return id;
    },

    duplicateFurniture: (itemId) => {
      const current = get().plan;
      const src = current?.furnitureItems.find((f) => f.id === itemId);
      if (!src) return null;
      const id = uid("furn");
      commit((draft) => {
        draft.furnitureItems.push({
          ...src,
          id,
          x: Number((src.x + 1.5).toFixed(2)),
          y: Number((src.y + 1.5).toFixed(2)),
        });
      });
      return id;
    },

    updateFurniture: (itemId, patch, recordHistory = true) =>
      commit((draft) => {
        const f = draft.furnitureItems.find((x) => x.id === itemId);
        if (f && !f.locked) Object.assign(f, patch);
        else if (f && patch.locked !== undefined) f.locked = patch.locked;
      }, recordHistory),

    deleteFurniture: (itemId) =>
      commit((draft) => {
        draft.furnitureItems = draft.furnitureItems.filter(
          (f) => f.id !== itemId
        );
      }),

    updateExterior: (patch) =>
      commit((draft) => {
        draft.exterior = { ...draft.exterior, ...patch };
      }),
  };
});
