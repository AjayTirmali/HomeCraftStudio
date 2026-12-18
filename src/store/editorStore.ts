"use client";

import { create } from "zustand";
import type { SelectedEntity } from "@/types/architecture";

export type WorkspaceTab =
  | "split"
  | "2d"
  | "3d"
  | "walk"
  | "interior"
  | "exterior"
  | "presentation";

export type EditorTool =
  | "select"
  | "pan"
  | "wall"
  | "rect-room"
  | "poly-room"
  | "door"
  | "window"
  | "staircase"
  | "column"
  | "measure";

export type CameraPreset =
  | "iso"
  | "top"
  | "front"
  | "rear"
  | "left"
  | "right"
  | "reset";

export type SectionMode =
  | "none"
  | "horizontal-cutaway"
  | "vertical-section"
  | "exploded";

export type QualityProfile = "low" | "balanced" | "high";

export interface PendingFurniturePlacement {
  catalogId: string;
}

interface EditorStoreState {
  activeTab: WorkspaceTab;
  floating3DBlockOpen: boolean;
  activeTool: EditorTool;
  activeFloorId: string;
  isolateActiveFloor: boolean;
  showReferenceFloors: boolean;
  selected: SelectedEntity;
  pendingFurniture: PendingFurniturePlacement | null;

  // Snapping & Grid
  snapToGrid: boolean;
  snapToAngle: boolean;
  snapToEndpoint: boolean;
  gridSize: number;

  // Scene Layer Toggles
  showGrid: boolean;
  showMeasurements: boolean;
  showLabels: boolean;
  showWalls: boolean;
  showCeilings: boolean;
  showFurniture: boolean;
  showLighting: boolean;
  showExterior: boolean;
  isolatedRoomId: string | null;

  // 3D Camera & Cutaways
  cameraPreset: CameraPreset;
  cameraPresetTick: number;
  focusRoomTick: number;
  sectionMode: SectionMode;
  cutawayHeightRatio: number; // 0.2..1.0
  transformMode: "translate" | "rotate" | "scale";

  // Live Walking Preview Controls
  walkSpeed: number; // m/s
  eyeHeight: number; // meters
  walkFov: number;
  headBob: boolean;
  wallCollision: boolean;
  flashlightOn: boolean;
  sunTimeOfDay: number; // 0..24 hours
  pointerLockEnabled: boolean;
  walkCommand: { forward: number; right: number; turn: number; ascend: number };
  walkTeleportPos: { x: number; y: number; z: number; yaw?: number; tick: number } | null;
  walkPlayerPose: { x: number; z: number; yaw: number; floorName: string; roomName: string };

  // Quality
  qualityProfile: QualityProfile;

  // Actions
  setActiveTab: (tab: WorkspaceTab) => void;
  setFloating3DBlockOpen: (open: boolean) => void;
  setActiveTool: (tool: EditorTool) => void;
  setActiveFloorId: (floorId: string) => void;
  setIsolateActiveFloor: (v: boolean) => void;
  setShowReferenceFloors: (v: boolean) => void;
  setSelected: (sel: SelectedEntity) => void;
  setPendingFurniture: (p: PendingFurniturePlacement | null) => void;
  setSnapSettings: (
    patch: Partial<{
      snapToGrid: boolean;
      snapToAngle: boolean;
      snapToEndpoint: boolean;
      gridSize: number;
    }>
  ) => void;
  toggleLayer: (
    key:
      | "showGrid"
      | "showMeasurements"
      | "showLabels"
      | "showWalls"
      | "showCeilings"
      | "showFurniture"
      | "showLighting"
      | "showExterior"
  ) => void;
  setIsolatedRoomId: (roomId: string | null) => void;
  triggerCameraPreset: (preset: CameraPreset) => void;
  triggerFocusRoom: () => void;
  setSectionMode: (mode: SectionMode) => void;
  setCutawayHeightRatio: (r: number) => void;
  setTransformMode: (m: "translate" | "rotate" | "scale") => void;
  setWalkSettings: (
    patch: Partial<{
      walkSpeed: number;
      eyeHeight: number;
      walkFov: number;
      headBob: boolean;
      wallCollision: boolean;
      flashlightOn: boolean;
      sunTimeOfDay: number;
      pointerLockEnabled: boolean;
    }>
  ) => void;
  setWalkCommand: (cmd: Partial<EditorStoreState["walkCommand"]>) => void;
  teleportWalkTo: (x: number, y: number, z: number, yaw?: number) => void;
  setWalkPlayerPose: (pose: EditorStoreState["walkPlayerPose"]) => void;
  setQualityProfile: (q: QualityProfile) => void;
}

export const useEditorStore = create<EditorStoreState>((set) => ({
  activeTab: "split",
  floating3DBlockOpen: false,
  activeTool: "select",
  activeFloorId: "floor-0",
  isolateActiveFloor: false,
  showReferenceFloors: true,
  selected: null,
  pendingFurniture: null,

  snapToGrid: true,
  snapToAngle: true,
  snapToEndpoint: true,
  gridSize: 1,

  showGrid: true,
  showMeasurements: true,
  showLabels: true,
  showWalls: true,
  showCeilings: false,
  showFurniture: true,
  showLighting: true,
  showExterior: true,
  isolatedRoomId: null,

  cameraPreset: "iso",
  cameraPresetTick: 0,
  focusRoomTick: 0,
  sectionMode: "none",
  cutawayHeightRatio: 0.72,
  transformMode: "translate",

  walkSpeed: 4.5,
  eyeHeight: 1.65,
  walkFov: 68,
  headBob: true,
  wallCollision: true,
  flashlightOn: false,
  sunTimeOfDay: 14,
  pointerLockEnabled: false,
  walkCommand: { forward: 0, right: 0, turn: 0, ascend: 0 },
  walkTeleportPos: null,
  walkPlayerPose: { x: 4, z: 4, yaw: 0, floorName: "Ground Floor", roomName: "Outside" },

  qualityProfile: "balanced",

  setActiveTab: (activeTab) => set({ activeTab }),
  setFloating3DBlockOpen: (floating3DBlockOpen) => set({ floating3DBlockOpen }),
  setActiveTool: (activeTool) => set({ activeTool }),
  setActiveFloorId: (activeFloorId) => set({ activeFloorId }),
  setIsolateActiveFloor: (isolateActiveFloor) => set({ isolateActiveFloor }),
  setShowReferenceFloors: (showReferenceFloors) => set({ showReferenceFloors }),
  setSelected: (selected) => set({ selected }),
  setPendingFurniture: (pendingFurniture) => set({ pendingFurniture }),
  setSnapSettings: (patch) => set((s) => ({ ...s, ...patch })),
  toggleLayer: (key) => set((s) => ({ [key]: !s[key] })),
  setIsolatedRoomId: (isolatedRoomId) => set({ isolatedRoomId }),
  triggerCameraPreset: (cameraPreset) =>
    set((s) => ({ cameraPreset, cameraPresetTick: s.cameraPresetTick + 1 })),
  triggerFocusRoom: () =>
    set((s) => ({ focusRoomTick: s.focusRoomTick + 1 })),
  setSectionMode: (sectionMode) => set({ sectionMode }),
  setCutawayHeightRatio: (cutawayHeightRatio) => set({ cutawayHeightRatio }),
  setTransformMode: (transformMode) => set({ transformMode }),
  setWalkSettings: (patch) => set((s) => ({ ...s, ...patch })),
  setWalkCommand: (cmd) =>
    set((s) => ({ walkCommand: { ...s.walkCommand, ...cmd } })),
  teleportWalkTo: (x, y, z, yaw) =>
    set((s) => ({
      walkTeleportPos: {
        x,
        y,
        z,
        yaw,
        tick: (s.walkTeleportPos?.tick ?? 0) + 1,
      },
    })),
  setWalkPlayerPose: (walkPlayerPose) => set({ walkPlayerPose }),
  setQualityProfile: (qualityProfile) => set({ qualityProfile }),
}));
