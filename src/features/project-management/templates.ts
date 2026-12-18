import type {
  BuildingType,
  Door,
  Floor,
  FurnitureItem,
  HousePlan,
  MeasurementUnit,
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
} from "@/lib/geometry/polygon";
import {
  defaultSlabThickness,
  defaultWallThickness,
  fromMeters,
} from "@/lib/geometry/units";

export type TemplateId =
  | "blank"
  | "modern-villa"
  | "urban-duplex"
  | "courtyard-home";

export interface CreateTemplateOptions {
  id: string;
  name: string;
  plotWidth: number;
  plotLength: number;
  measurementUnit: MeasurementUnit;
  totalFloors: number;
  buildingType: BuildingType;
  ceilingHeight: number;
  templateId: TemplateId;
}

function makeRoomWalls(
  floorId: string,
  room: Room,
  wallThickness: number,
  wallHeight: number,
  isExterior: boolean
): Wall[] {
  const walls: Wall[] = [];
  const poly = room.polygon2D;
  for (let i = 0; i < poly.length; i++) {
    const start = poly[i];
    const end = poly[(i + 1) % poly.length];
    const wallId = `${room.id}-w${i + 1}`;
    walls.push({
      id: wallId,
      floorId,
      roomId: room.id,
      start: { ...start },
      end: { ...end },
      thickness: wallThickness,
      height: wallHeight,
      materialId: isExterior ? "ext-stucco-white" : "wall-plaster-warm",
      interiorColor: room.wallColor || "#F3EFEA",
      exteriorColor: "#EAE6DF",
      isExterior,
    });
  }
  return walls;
}

function buildRoom(
  id: string,
  floorId: string,
  name: string,
  type: RoomType,
  x: number,
  y: number,
  w: number,
  l: number,
  wallHeight: number,
  orientation: string,
  floorMaterialId: string,
  wallColor = "#F3EFEA",
  ceilingFixture: Room["ceilingFixture"] = "recessed"
): Room {
  const polygon2D = createRectPolygon(x, y, w, l);
  const bounds = calculatePolygonBounds(polygon2D);
  return {
    id,
    floorId,
    name,
    type,
    polygon2D,
    area: calculatePolygonArea(polygon2D),
    wallHeight,
    dimensions: { width: bounds.width, length: bounds.length },
    orientation,
    floorMaterialId,
    ceilingMaterialId: "ceiling-white",
    wallColor,
    wallTextureId: "wall-plaster-warm",
    skirtingEnabled: true,
    falseCeiling: type === "living" || type === "master_bedroom",
    ceilingFixture,
    lightingIntensity: 1.2,
    wallIds: [],
    visible: true,
    locked: false,
  };
}

export function createHousePlanFromTemplate(
  opts: CreateTemplateOptions
): HousePlan {
  const now = new Date().toISOString();
  const u = opts.measurementUnit;
  const s = (feetVal: number) =>
    u === "ft" ? feetVal : Number((feetVal * 0.3048).toFixed(2));
  const wallT = defaultWallThickness(u);
  const slabT = defaultSlabThickness(u);
  const h = opts.ceilingHeight;

  const floors: Floor[] = [];
  const walls: Wall[] = [];
  const doors: Door[] = [];
  const windows: WindowOpening[] = [];
  const staircases: Staircase[] = [];
  const furnitureItems: FurnitureItem[] = [];

  const floorNames = [
    "Ground Floor",
    "First Floor",
    "Second Floor",
    "Third Floor",
    "Terrace Level",
  ];

  for (let i = 0; i < opts.totalFloors; i++) {
    floors.push({
      id: `floor-${i}`,
      name: floorNames[i] ?? `Level ${i + 1}`,
      levelIndex: i,
      elevation: Number((i * (h + slabT)).toFixed(2)),
      floorToFloorHeight: h + slabT,
      floorThickness: slabT,
      visible: true,
      locked: false,
      rooms: [],
    });
  }

  if (opts.templateId !== "blank") {
    const f0 = floors[0];
    const cx = Math.max(s(4), (opts.plotWidth - s(32)) / 2);
    const cy = Math.max(s(6), (opts.plotLength - s(36)) / 2);

    // Ground Floor Rooms
    const living = buildRoom(
      "room-living",
      f0.id,
      "Living Room",
      "living",
      cx,
      cy,
      s(18),
      s(16),
      h,
      "South-East",
      "floor-oak",
      "#F3EFEA",
      "chandelier"
    );
    const dining = buildRoom(
      "room-dining",
      f0.id,
      "Dining Area",
      "dining",
      cx + s(18),
      cy,
      s(14),
      s(12),
      h,
      "East",
      "floor-oak",
      "#EDF2F7",
      "pendant"
    );
    const kitchen = buildRoom(
      "room-kitchen",
      f0.id,
      "Modern Kitchen",
      "kitchen",
      cx + s(18),
      cy + s(12),
      s(14),
      s(14),
      h,
      "North-East",
      "floor-marble",
      "#F8FAFC",
      "recessed"
    );
    const foyer = buildRoom(
      "room-hall",
      f0.id,
      "Staircase Hallway",
      "hallway",
      cx,
      cy + s(16),
      s(18),
      s(10),
      h,
      "West",
      "floor-porcelain-tile",
      "#F3EFEA",
      "recessed"
    );
    const guestBed = buildRoom(
      "room-guest-bed",
      f0.id,
      "Guest Bedroom",
      "bedroom",
      cx,
      cy + s(26),
      s(18),
      s(12),
      h,
      "North-West",
      "floor-oak",
      "#CBD5C0",
      "fan"
    );
    const groundBath = buildRoom(
      "room-bath-0",
      f0.id,
      "Powder & Bath",
      "bathroom",
      cx + s(18),
      cy + s(26),
      s(14),
      s(12),
      h,
      "North",
      "floor-porcelain-tile",
      "#EDF2F7",
      "recessed"
    );

    const gfRooms =
      opts.templateId === "urban-duplex"
        ? [living, dining, kitchen, foyer]
        : [living, dining, kitchen, foyer, guestBed, groundBath];

    for (const r of gfRooms) {
      const rw = makeRoomWalls(f0.id, r, wallT, h, true);
      r.wallIds = rw.map((w) => w.id);
      f0.rooms.push(r);
      walls.push(...rw);
    }

    // Doors on Ground Floor
    doors.push(
      {
        id: "door-main",
        floorId: f0.id,
        wallId: "room-living-w1",
        positionAlongWall: 0.3,
        width: s(3.5),
        height: s(7),
        sillHeight: 0,
        frameThickness: s(0.25),
        doorType: "hinged",
        swingDirection: "left",
        swingInward: true,
        materialId: "furn-oak",
        color: "#6B4423",
      },
      {
        id: "door-living-dining",
        floorId: f0.id,
        wallId: "room-living-w2",
        positionAlongWall: 0.45,
        width: s(5),
        height: s(7.5),
        sillHeight: 0,
        frameThickness: s(0.2),
        doorType: "arch",
        swingDirection: "left",
        swingInward: true,
        materialId: "furn-oak",
        color: "#8C5A32",
      },
      {
        id: "door-dining-kitchen",
        floorId: f0.id,
        wallId: "room-dining-w3",
        positionAlongWall: 0.5,
        width: s(4),
        height: s(7),
        sillHeight: 0,
        frameThickness: s(0.2),
        doorType: "sliding",
        swingDirection: "right",
        swingInward: true,
        materialId: "furn-oak",
        color: "#475569",
      },
      {
        id: "door-living-hall",
        floorId: f0.id,
        wallId: "room-living-w3",
        positionAlongWall: 0.5,
        width: s(3.5),
        height: s(7),
        sillHeight: 0,
        frameThickness: s(0.2),
        doorType: "arch",
        swingDirection: "left",
        swingInward: true,
        materialId: "furn-oak",
        color: "#6B4423",
      }
    );

    if (opts.templateId !== "urban-duplex") {
      doors.push(
        {
          id: "door-guest-bed",
          floorId: f0.id,
          wallId: "room-guest-bed-w1",
          positionAlongWall: 0.5,
          width: s(3),
          height: s(7),
          sillHeight: 0,
          frameThickness: s(0.2),
          doorType: "hinged",
          swingDirection: "right",
          swingInward: true,
          materialId: "furn-oak",
          color: "#6B4423",
        },
        {
          id: "door-bath-0",
          floorId: f0.id,
          wallId: "room-bath-0-w4",
          positionAlongWall: 0.4,
          width: s(2.75),
          height: s(7),
          sillHeight: 0,
          frameThickness: s(0.2),
          doorType: "hinged",
          swingDirection: "left",
          swingInward: true,
          materialId: "furn-oak",
          color: "#94A3B8",
        }
      );
    }

    // Windows on Ground Floor
    windows.push(
      {
        id: "win-living-front",
        floorId: f0.id,
        wallId: "room-living-w1",
        positionAlongWall: 0.72,
        width: s(6),
        height: s(4.5),
        sillHeight: s(2.5),
        frameThickness: s(0.2),
        windowType: "casement",
        frameColor: "#1E293B",
        glassTint: "#BAE6FD",
        glassOpacity: 0.35,
      },
      {
        id: "win-living-west",
        floorId: f0.id,
        wallId: "room-living-w4",
        positionAlongWall: 0.5,
        width: s(5.5),
        height: s(4.5),
        sillHeight: s(2.5),
        frameThickness: s(0.2),
        windowType: "sliding",
        frameColor: "#1E293B",
        glassTint: "#BAE6FD",
        glassOpacity: 0.35,
      },
      {
        id: "win-dining-east",
        floorId: f0.id,
        wallId: "room-dining-w2",
        positionAlongWall: 0.5,
        width: s(5),
        height: s(4.5),
        sillHeight: s(2.5),
        frameThickness: s(0.2),
        windowType: "fixed",
        frameColor: "#1E293B",
        glassTint: "#BAE6FD",
        glassOpacity: 0.35,
      },
      {
        id: "win-kitchen-east",
        floorId: f0.id,
        wallId: "room-kitchen-w2",
        positionAlongWall: 0.5,
        width: s(4.5),
        height: s(3.5),
        sillHeight: s(3.5),
        frameThickness: s(0.2),
        windowType: "sliding",
        frameColor: "#1E293B",
        glassTint: "#BAE6FD",
        glassOpacity: 0.35,
      }
    );

    // Helper for placing catalog furniture in plan units
    const placeFurn = (
      id: string,
      floorId: string,
      roomId: string,
      catalogId: string,
      name: string,
      category: FurnitureItem["category"],
      x: number,
      y: number,
      rotation: number,
      wMeters: number,
      dMeters: number,
      hMeters: number,
      color: string,
      materialId: string
    ) => {
      furnitureItems.push({
        id,
        floorId,
        roomId,
        catalogId,
        name,
        category,
        x,
        y,
        z: 0,
        rotation,
        width: Number(fromMeters(wMeters, u).toFixed(2)),
        depth: Number(fromMeters(dMeters, u).toFixed(2)),
        height: Number(fromMeters(hMeters, u).toFixed(2)),
        color,
        materialId,
      });
    };

    // Living furniture
    placeFurn(
      "furn-sofa-1",
      f0.id,
      living.id,
      "sofa-lshape",
      "Sectional Sofa",
      "living",
      cx + s(7),
      cy + s(8),
      0,
      2.75,
      1.65,
      0.78,
      "#475569",
      "furn-linen"
    );
    placeFurn(
      "furn-ct-1",
      f0.id,
      living.id,
      "coffee-table",
      "Coffee Table",
      "living",
      cx + s(7),
      cy + s(11.5),
      0,
      1.2,
      0.65,
      0.42,
      "#A47148",
      "furn-oak"
    );
    placeFurn(
      "furn-tvu-1",
      f0.id,
      living.id,
      "tv-unit",
      "TV Console Unit",
      "living",
      cx + s(7),
      cy + s(14.5),
      180,
      1.85,
      0.45,
      0.52,
      "#6B4423",
      "furn-oak"
    );
    placeFurn(
      "furn-lamp-1",
      f0.id,
      living.id,
      "floor-lamp",
      "Arc Floor Lamp",
      "living",
      cx + s(13.5),
      cy + s(4),
      0,
      0.45,
      0.45,
      1.75,
      "#F59E0B",
      "furn-steel"
    );

    // Dining furniture
    placeFurn(
      "furn-dining-1",
      f0.id,
      dining.id,
      "dining-table-6",
      "6-Seater Dining Table",
      "dining",
      cx + s(25),
      cy + s(6),
      0,
      1.9,
      0.95,
      0.76,
      "#8C5A32",
      "furn-oak"
    );

    // Kitchen furniture
    placeFurn(
      "furn-island-1",
      f0.id,
      kitchen.id,
      "kitchen-island",
      "Kitchen Island",
      "kitchen",
      cx + s(24.5),
      cy + s(18.5),
      0,
      2.1,
      0.95,
      0.92,
      "#F1F5F9",
      "furn-ceramic"
    );
    placeFurn(
      "furn-stove-1",
      f0.id,
      kitchen.id,
      "stove-range",
      "Gas Stove / Hob",
      "kitchen",
      cx + s(30),
      cy + s(16),
      -90,
      0.85,
      0.65,
      0.9,
      "#334155",
      "furn-steel"
    );
    placeFurn(
      "furn-fridge-1",
      f0.id,
      kitchen.id,
      "refrigerator",
      "Double-Door Refrigerator",
      "kitchen",
      cx + s(30),
      cy + s(23),
      -90,
      0.92,
      0.78,
      1.85,
      "#94A3B8",
      "furn-steel"
    );
    placeFurn(
      "furn-sink-1",
      f0.id,
      kitchen.id,
      "kitchen-sink",
      "Kitchen Sink Station",
      "kitchen",
      cx + s(22),
      cy + s(24.2),
      180,
      0.95,
      0.65,
      0.9,
      "#CBD5E1",
      "furn-steel"
    );

    if (opts.templateId !== "urban-duplex") {
      placeFurn(
        "furn-bed-guest",
        f0.id,
        guestBed.id,
        "bed-double",
        "Queen Double Bed",
        "bedroom",
        cx + s(9),
        cy + s(32),
        180,
        1.6,
        2.05,
        1.05,
        "#E2E8F0",
        "furn-linen"
      );
      placeFurn(
        "furn-wc-0",
        f0.id,
        groundBath.id,
        "toilet-wc",
        "Modern Toilet",
        "bathroom",
        cx + s(29),
        cy + s(35),
        180,
        0.42,
        0.68,
        0.78,
        "#F8FAFC",
        "furn-ceramic"
      );
      placeFurn(
        "furn-basin-0",
        f0.id,
        groundBath.id,
        "washbasin",
        "Vanity Washbasin",
        "bathroom",
        cx + s(24),
        cy + s(36),
        180,
        0.85,
        0.5,
        0.85,
        "#F8FAFC",
        "furn-ceramic"
      );
    }

    // Upper Floor(s)
    if (floors.length > 1) {
      const f1 = floors[1];
      const masterBed = buildRoom(
        "room-master-bed",
        f1.id,
        "Master Bedroom",
        "master_bedroom",
        cx,
        cy,
        s(18),
        s(16),
        h,
        "South-East",
        "floor-walnut",
        "#EDF2F7",
        "fan"
      );
      const upperLounge = buildRoom(
        "room-upper-lounge",
        f1.id,
        "Upper Gallery",
        "hallway",
        cx,
        cy + s(16),
        s(18),
        s(10),
        h,
        "West",
        "floor-oak",
        "#F3EFEA",
        "recessed"
      );
      const balcony = buildRoom(
        "room-balcony",
        f1.id,
        "Front Balcony",
        "balcony",
        cx + s(18),
        cy,
        s(14),
        s(10),
        s(3.5),
        "South-East",
        "floor-terracotta",
        "#EAE6DF",
        "none"
      );
      const masterBath = buildRoom(
        "room-master-bath",
        f1.id,
        "Master Ensuite",
        "bathroom",
        cx + s(18),
        cy + s(10),
        s(14),
        s(16),
        h,
        "East",
        "floor-marble",
        "#F8FAFC",
        "recessed"
      );

      for (const r of [masterBed, upperLounge, balcony, masterBath]) {
        const rw = makeRoomWalls(
          f1.id,
          r,
          wallT,
          r.type === "balcony" ? s(3.5) : h,
          true
        );
        r.wallIds = rw.map((w) => w.id);
        f1.rooms.push(r);
        walls.push(...rw);
      }

      doors.push(
        {
          id: "door-master-balcony",
          floorId: f1.id,
          wallId: "room-master-bed-w2",
          positionAlongWall: 0.45,
          width: s(5),
          height: s(7),
          sillHeight: 0,
          frameThickness: s(0.2),
          doorType: "sliding",
          swingDirection: "left",
          swingInward: true,
          materialId: "furn-steel",
          color: "#334155",
        },
        {
          id: "door-master-bath",
          floorId: f1.id,
          wallId: "room-master-bath-w4",
          positionAlongWall: 0.6,
          width: s(3),
          height: s(7),
          sillHeight: 0,
          frameThickness: s(0.2),
          doorType: "hinged",
          swingDirection: "right",
          swingInward: true,
          materialId: "furn-oak",
          color: "#6B4423",
        }
      );

      windows.push(
        {
          id: "win-master-front",
          floorId: f1.id,
          wallId: "room-master-bed-w1",
          positionAlongWall: 0.5,
          width: s(7),
          height: s(4.8),
          sillHeight: s(2.2),
          frameThickness: s(0.2),
          windowType: "casement",
          frameColor: "#1E293B",
          glassTint: "#BAE6FD",
          glassOpacity: 0.35,
        },
        {
          id: "win-bath-east",
          floorId: f1.id,
          wallId: "room-master-bath-w2",
          positionAlongWall: 0.5,
          width: s(4),
          height: s(3),
          sillHeight: s(4),
          frameThickness: s(0.2),
          windowType: "fixed",
          frameColor: "#1E293B",
          glassTint: "#BAE6FD",
          glassOpacity: 0.45,
        }
      );

      placeFurn(
        "furn-king-bed",
        f1.id,
        masterBed.id,
        "bed-king",
        "King-Size Bed",
        "bedroom",
        cx + s(8),
        cy + s(8),
        0,
        1.95,
        2.15,
        1.1,
        "#D8D2C8",
        "furn-linen"
      );
      placeFurn(
        "furn-wardrobe-1",
        f1.id,
        masterBed.id,
        "wardrobe",
        "Built-in Wardrobe",
        "bedroom",
        cx + s(3),
        cy + s(14.5),
        180,
        1.8,
        0.62,
        2.25,
        "#9C6B43",
        "furn-oak"
      );
      placeFurn(
        "furn-bathtub-1",
        f1.id,
        masterBath.id,
        "bathtub",
        "Freestanding Bathtub",
        "bathroom",
        cx + s(26),
        cy + s(21),
        90,
        1.7,
        0.8,
        0.6,
        "#F8FAFC",
        "furn-ceramic"
      );
      placeFurn(
        "furn-shower-1",
        f1.id,
        masterBath.id,
        "shower-enclosure",
        "Glass Shower Enclosure",
        "bathroom",
        cx + s(29),
        cy + s(13),
        0,
        1.0,
        1.0,
        2.1,
        "#BAE6FD",
        "furn-steel"
      );

      // Connecting Staircase
      const steps = 16;
      const totalRise = f1.elevation - f0.elevation;
      staircases.push({
        id: "stair-main",
        floorId: f0.id,
        targetFloorId: f1.id,
        type: "l-shaped",
        x: cx + s(5),
        y: cy + s(21),
        rotation: 0,
        width: s(3.8),
        totalRise,
        totalRun: s(11),
        steps,
        riserHeight: Number((totalRise / steps).toFixed(3)),
        treadDepth: Number((s(11) / steps).toFixed(3)),
        landingLength: s(4),
        landingWidth: s(3.8),
        startingElevation: f0.elevation,
        endingElevation: f1.elevation,
        materialId: "floor-oak",
        color: "#A47148",
        railingType: "glass",
        handrailHeight: s(3.2),
      });
    }
  }

  const totalArea = floors.reduce(
    (sum, fl) => sum + fl.rooms.reduce((rs, r) => rs + r.area, 0),
    0
  );

  return {
    id: opts.id,
    name: opts.name,
    metadata: {
      plotWidth: opts.plotWidth,
      plotLength: opts.plotLength,
      totalArea: Number(totalArea.toFixed(2)),
      ceilingHeight: opts.ceilingHeight,
      totalFloors: floors.length,
      measurementUnit: u,
      buildingType: opts.buildingType,
      createdAt: now,
      updatedAt: now,
    },
    floors,
    walls,
    doors,
    windows,
    columns: [],
    staircases,
    furnitureItems,
    materials: [],
    exterior: {
      facadeMaterialId: "ext-stucco-white",
      facadeColor: "#EAE6DF",
      accentMaterialId: "ext-wood-cladding",
      accentColor: "#8C5A32",
      roofType: opts.templateId === "courtyard-home" ? "sloped" : "flat",
      roofMaterialId:
        opts.templateId === "courtyard-home"
          ? "roof-terracotta-tile"
          : "roof-standing-seam",
      roofColor:
        opts.templateId === "courtyard-home" ? "#9A4635" : "#3B4252",
      roofPitch: 22,
      parapetHeight: s(2.5),
      compoundWallEnabled: true,
      compoundWallHeight: s(5.5),
      compoundWallMaterialId: "ext-stone-slate",
      mainGateWidth: s(12),
      mainGateStyle: "modern-slat",
      drivewayEnabled: true,
      parkingEnabled: true,
      gardenEnabled: true,
      balconyRailingType: "glass",
      exteriorLightsEnabled: true,
      rainwaterDrainageEnabled: true,
      frontSetback: s(6),
    },
  };
}
