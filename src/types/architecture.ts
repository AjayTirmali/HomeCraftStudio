export type MeasurementUnit = "ft" | "m";

export type BuildingType =
  | "villa"
  | "duplex"
  | "apartment"
  | "bungalow"
  | "townhouse"
  | "custom";

export interface Point2D {
  x: number;
  y: number;
}

export type RoomType =
  | "living"
  | "bedroom"
  | "master_bedroom"
  | "kitchen"
  | "dining"
  | "bathroom"
  | "toilet"
  | "balcony"
  | "hallway"
  | "utility"
  | "staircase"
  | "storage"
  | "custom";

export type CeilingFixtureType =
  | "none"
  | "recessed"
  | "chandelier"
  | "fan"
  | "pendant";

export interface Room {
  id: string;
  floorId: string;
  name: string;
  type: RoomType;
  polygon2D: Point2D[];
  area: number;
  wallHeight: number;
  dimensions: {
    width: number;
    length: number;
  };
  orientation: string;
  floorMaterialId: string;
  ceilingMaterialId: string;
  wallColor: string;
  wallTextureId: string;
  skirtingEnabled: boolean;
  falseCeiling: boolean;
  ceilingFixture: CeilingFixtureType;
  lightingIntensity: number;
  wallIds: string[];
  locked?: boolean;
  visible?: boolean;
}

export interface Floor {
  id: string;
  name: string;
  levelIndex: number;
  elevation: number;
  floorToFloorHeight: number;
  floorThickness: number;
  visible: boolean;
  locked: boolean;
  rooms: Room[];
}

export interface Wall {
  id: string;
  floorId: string;
  roomId?: string;
  start: Point2D;
  end: Point2D;
  thickness: number;
  height: number;
  materialId: string;
  interiorColor: string;
  exteriorColor: string;
  isExterior: boolean;
  locked?: boolean;
  visible?: boolean;
}

export type DoorType = "hinged" | "double" | "sliding" | "arch";

export interface Door {
  id: string;
  floorId: string;
  wallId: string;
  positionAlongWall: number; // 0..1 normalized along wall start->end
  width: number;
  height: number;
  sillHeight: number;
  frameThickness: number;
  doorType: DoorType;
  swingDirection: "left" | "right";
  swingInward: boolean;
  materialId: string;
  color: string;
  openAngle?: number;
}

export type WindowType = "casement" | "sliding" | "fixed" | "bay";

export interface WindowOpening {
  id: string;
  floorId: string;
  wallId: string;
  positionAlongWall: number; // 0..1
  width: number;
  height: number;
  sillHeight: number;
  frameThickness: number;
  windowType: WindowType;
  frameColor: string;
  glassTint: string;
  glassOpacity: number;
}

export interface Column {
  id: string;
  floorId: string;
  x: number;
  y: number;
  width: number;
  depth: number;
  height: number;
  shape: "rectangular" | "circular";
  materialId: string;
  color: string;
}

export type StaircaseType = "straight" | "l-shaped" | "u-shaped" | "spiral";
export type RailingType = "glass" | "wood" | "metal" | "none";

export interface Staircase {
  id: string;
  floorId: string;
  targetFloorId?: string;
  type: StaircaseType;
  x: number;
  y: number;
  rotation: number; // degrees
  width: number;
  totalRise: number;
  totalRun: number;
  steps: number;
  riserHeight: number;
  treadDepth: number;
  landingLength: number;
  landingWidth: number;
  startingElevation: number;
  endingElevation: number;
  materialId: string;
  color: string;
  railingType: RailingType;
  handrailHeight: number;
}

export type FurnitureCategory =
  | "living"
  | "bedroom"
  | "kitchen"
  | "bathroom"
  | "dining"
  | "decor"
  | "custom";

export interface FurnitureItem {
  id: string;
  floorId: string;
  roomId?: string;
  catalogId: string;
  name: string;
  category: FurnitureCategory;
  x: number;
  y: number;
  z: number; // local elevation offset above floor
  rotation: number; // degrees around vertical axis
  width: number;
  depth: number;
  height: number;
  color: string;
  materialId: string;
  locked?: boolean;
  customModelUrl?: string;
}

export interface MaterialAssignment {
  id: string;
  targetType: "wall" | "floor" | "ceiling" | "exterior" | "roof" | "furniture";
  targetId: string;
  materialId: string;
  colorOverride?: string;
}

export type RoofType = "flat" | "sloped" | "terrace";

export interface ExteriorConfiguration {
  facadeMaterialId: string;
  facadeColor: string;
  accentMaterialId: string;
  accentColor: string;
  roofType: RoofType;
  roofMaterialId: string;
  roofColor: string;
  roofPitch: number; // degrees for sloped
  parapetHeight: number;
  compoundWallEnabled: boolean;
  compoundWallHeight: number;
  compoundWallMaterialId: string;
  mainGateWidth: number;
  mainGateStyle: "modern-slat" | "wrought-iron" | "solid-wood";
  drivewayEnabled: boolean;
  parkingEnabled: boolean;
  gardenEnabled: boolean;
  balconyRailingType: RailingType;
  exteriorLightsEnabled: boolean;
  rainwaterDrainageEnabled: boolean;
  frontSetback: number;
}

export interface HouseMetadata {
  plotWidth: number;
  plotLength: number;
  totalArea: number;
  ceilingHeight: number;
  totalFloors: number;
  measurementUnit: MeasurementUnit;
  buildingType: BuildingType;
  createdAt: string;
  updatedAt: string;
}

export interface HousePlan {
  id: string;
  name: string;
  metadata: HouseMetadata;
  floors: Floor[];
  walls: Wall[];
  doors: Door[];
  windows: WindowOpening[];
  columns: Column[];
  staircases: Staircase[];
  furnitureItems: FurnitureItem[];
  materials: MaterialAssignment[];
  exterior: ExteriorConfiguration;
}

export type SelectedEntity =
  | { type: "room"; id: string }
  | { type: "wall"; id: string }
  | { type: "door"; id: string }
  | { type: "window"; id: string }
  | { type: "column"; id: string }
  | { type: "staircase"; id: string }
  | { type: "furniture"; id: string }
  | { type: "floor"; id: string }
  | null;

export interface ValidationIssue {
  id: string;
  severity: "warning" | "error" | "info";
  category:
    | "room"
    | "wall"
    | "opening"
    | "staircase"
    | "furniture"
    | "floor";
  message: string;
  entityId?: string;
  floorId?: string;
}
