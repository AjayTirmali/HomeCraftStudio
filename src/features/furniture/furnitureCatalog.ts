import type { FurnitureCategory, MeasurementUnit } from "@/types/architecture";
import { fromMeters } from "@/lib/geometry/units";

export interface FurnitureCatalogItem {
  id: string;
  name: string;
  category: FurnitureCategory;
  widthMeters: number;
  depthMeters: number;
  heightMeters: number;
  defaultColor: string;
  defaultMaterialId: string;
  shapeHint:
    | "sofa"
    | "table"
    | "tv-unit"
    | "tv"
    | "bookshelf"
    | "lamp"
    | "bed"
    | "wardrobe"
    | "desk"
    | "cabinet"
    | "island"
    | "fridge"
    | "stove"
    | "sink"
    | "chimney"
    | "toilet"
    | "shower"
    | "bathtub"
    | "mirror"
    | "dining-set"
    | "chair"
    | "plant";
}

export const FURNITURE_CATALOG: FurnitureCatalogItem[] = [
  // Living Room
  {
    id: "sofa-3seat",
    name: "3-Seater Sofa",
    category: "living",
    widthMeters: 2.15,
    depthMeters: 0.92,
    heightMeters: 0.78,
    defaultColor: "#64748B",
    defaultMaterialId: "furn-linen",
    shapeHint: "sofa",
  },
  {
    id: "sofa-lshape",
    name: "Sectional Sofa",
    category: "living",
    widthMeters: 2.75,
    depthMeters: 1.65,
    heightMeters: 0.78,
    defaultColor: "#475569",
    defaultMaterialId: "furn-linen",
    shapeHint: "sofa",
  },
  {
    id: "coffee-table",
    name: "Coffee Table",
    category: "living",
    widthMeters: 1.2,
    depthMeters: 0.65,
    heightMeters: 0.42,
    defaultColor: "#A47148",
    defaultMaterialId: "furn-oak",
    shapeHint: "table",
  },
  {
    id: "tv-unit",
    name: "TV Console Unit",
    category: "living",
    widthMeters: 1.85,
    depthMeters: 0.45,
    heightMeters: 0.52,
    defaultColor: "#6B4423",
    defaultMaterialId: "furn-oak",
    shapeHint: "tv-unit",
  },
  {
    id: "television-65",
    name: "65\" OLED Television",
    category: "living",
    widthMeters: 1.45,
    depthMeters: 0.1,
    heightMeters: 0.85,
    defaultColor: "#0F172A",
    defaultMaterialId: "furn-steel",
    shapeHint: "tv",
  },
  {
    id: "bookshelf",
    name: "Architectural Bookshelf",
    category: "living",
    widthMeters: 1.2,
    depthMeters: 0.36,
    heightMeters: 2.0,
    defaultColor: "#8C5A32",
    defaultMaterialId: "furn-oak",
    shapeHint: "bookshelf",
  },
  {
    id: "side-table",
    name: "Side Table",
    category: "living",
    widthMeters: 0.5,
    depthMeters: 0.5,
    heightMeters: 0.55,
    defaultColor: "#B6895B",
    defaultMaterialId: "furn-oak",
    shapeHint: "table",
  },
  {
    id: "floor-lamp",
    name: "Arc Floor Lamp",
    category: "living",
    widthMeters: 0.45,
    depthMeters: 0.45,
    heightMeters: 1.75,
    defaultColor: "#F59E0B",
    defaultMaterialId: "furn-steel",
    shapeHint: "lamp",
  },

  // Bedroom
  {
    id: "bed-single",
    name: "Single Bed",
    category: "bedroom",
    widthMeters: 1.05,
    depthMeters: 2.0,
    heightMeters: 0.95,
    defaultColor: "#CBD5E1",
    defaultMaterialId: "furn-linen",
    shapeHint: "bed",
  },
  {
    id: "bed-double",
    name: "Queen Double Bed",
    category: "bedroom",
    widthMeters: 1.6,
    depthMeters: 2.05,
    heightMeters: 1.05,
    defaultColor: "#E2E8F0",
    defaultMaterialId: "furn-linen",
    shapeHint: "bed",
  },
  {
    id: "bed-king",
    name: "King-Size Bed",
    category: "bedroom",
    widthMeters: 1.95,
    depthMeters: 2.15,
    heightMeters: 1.1,
    defaultColor: "#D8D2C8",
    defaultMaterialId: "furn-linen",
    shapeHint: "bed",
  },
  {
    id: "wardrobe",
    name: "Built-in Wardrobe",
    category: "bedroom",
    widthMeters: 1.8,
    depthMeters: 0.62,
    heightMeters: 2.25,
    defaultColor: "#9C6B43",
    defaultMaterialId: "furn-oak",
    shapeHint: "wardrobe",
  },
  {
    id: "dressing-table",
    name: "Dressing Table",
    category: "bedroom",
    widthMeters: 1.15,
    depthMeters: 0.48,
    heightMeters: 1.45,
    defaultColor: "#C49A6C",
    defaultMaterialId: "furn-oak",
    shapeHint: "desk",
  },
  {
    id: "bedside-table",
    name: "Bedside Nightstand",
    category: "bedroom",
    widthMeters: 0.5,
    depthMeters: 0.42,
    heightMeters: 0.52,
    defaultColor: "#8B5A2B",
    defaultMaterialId: "furn-oak",
    shapeHint: "cabinet",
  },
  {
    id: "study-desk",
    name: "Study Desk",
    category: "bedroom",
    widthMeters: 1.4,
    depthMeters: 0.68,
    heightMeters: 0.75,
    defaultColor: "#B6895B",
    defaultMaterialId: "furn-oak",
    shapeHint: "desk",
  },

  // Kitchen
  {
    id: "kitchen-base-cabinet",
    name: "Base Cabinet & Countertop",
    category: "kitchen",
    widthMeters: 1.8,
    depthMeters: 0.65,
    heightMeters: 0.9,
    defaultColor: "#E2E8F0",
    defaultMaterialId: "furn-ceramic",
    shapeHint: "cabinet",
  },
  {
    id: "kitchen-wall-cabinet",
    name: "Wall Cabinet",
    category: "kitchen",
    widthMeters: 1.6,
    depthMeters: 0.36,
    heightMeters: 0.75,
    defaultColor: "#CBD5E1",
    defaultMaterialId: "furn-oak",
    shapeHint: "wardrobe",
  },
  {
    id: "kitchen-island",
    name: "Kitchen Island",
    category: "kitchen",
    widthMeters: 2.1,
    depthMeters: 0.95,
    heightMeters: 0.92,
    defaultColor: "#F1F5F9",
    defaultMaterialId: "furn-ceramic",
    shapeHint: "island",
  },
  {
    id: "refrigerator",
    name: "Double-Door Refrigerator",
    category: "kitchen",
    widthMeters: 0.92,
    depthMeters: 0.78,
    heightMeters: 1.85,
    defaultColor: "#94A3B8",
    defaultMaterialId: "furn-steel",
    shapeHint: "fridge",
  },
  {
    id: "stove-range",
    name: "Gas Stove / Hob",
    category: "kitchen",
    widthMeters: 0.85,
    depthMeters: 0.65,
    heightMeters: 0.9,
    defaultColor: "#334155",
    defaultMaterialId: "furn-steel",
    shapeHint: "stove",
  },
  {
    id: "kitchen-sink",
    name: "Kitchen Sink Station",
    category: "kitchen",
    widthMeters: 0.95,
    depthMeters: 0.65,
    heightMeters: 0.9,
    defaultColor: "#CBD5E1",
    defaultMaterialId: "furn-steel",
    shapeHint: "sink",
  },
  {
    id: "kitchen-chimney",
    name: "Range Hood Chimney",
    category: "kitchen",
    widthMeters: 0.9,
    depthMeters: 0.5,
    heightMeters: 0.8,
    defaultColor: "#64748B",
    defaultMaterialId: "furn-steel",
    shapeHint: "chimney",
  },

  // Bathroom
  {
    id: "washbasin",
    name: "Vanity Washbasin",
    category: "bathroom",
    widthMeters: 0.85,
    depthMeters: 0.5,
    heightMeters: 0.85,
    defaultColor: "#F8FAFC",
    defaultMaterialId: "furn-ceramic",
    shapeHint: "sink",
  },
  {
    id: "toilet-wc",
    name: "Modern Toilet",
    category: "bathroom",
    widthMeters: 0.42,
    depthMeters: 0.68,
    heightMeters: 0.78,
    defaultColor: "#F8FAFC",
    defaultMaterialId: "furn-ceramic",
    shapeHint: "toilet",
  },
  {
    id: "shower-enclosure",
    name: "Glass Shower Enclosure",
    category: "bathroom",
    widthMeters: 1.0,
    depthMeters: 1.0,
    heightMeters: 2.1,
    defaultColor: "#BAE6FD",
    defaultMaterialId: "furn-steel",
    shapeHint: "shower",
  },
  {
    id: "bathtub",
    name: "Freestanding Bathtub",
    category: "bathroom",
    widthMeters: 1.7,
    depthMeters: 0.8,
    heightMeters: 0.6,
    defaultColor: "#F8FAFC",
    defaultMaterialId: "furn-ceramic",
    shapeHint: "bathtub",
  },
  {
    id: "bath-mirror",
    name: "LED Vanity Mirror",
    category: "bathroom",
    widthMeters: 0.8,
    depthMeters: 0.08,
    heightMeters: 0.9,
    defaultColor: "#E0F2FE",
    defaultMaterialId: "furn-steel",
    shapeHint: "mirror",
  },

  // Dining
  {
    id: "dining-table-6",
    name: "6-Seater Dining Table",
    category: "dining",
    widthMeters: 1.9,
    depthMeters: 0.95,
    heightMeters: 0.76,
    defaultColor: "#8C5A32",
    defaultMaterialId: "furn-oak",
    shapeHint: "dining-set",
  },
  {
    id: "dining-chair",
    name: "Dining Chair",
    category: "dining",
    widthMeters: 0.48,
    depthMeters: 0.5,
    heightMeters: 0.85,
    defaultColor: "#8B5A2B",
    defaultMaterialId: "furn-leather",
    shapeHint: "chair",
  },
  {
    id: "sideboard",
    name: "Credenza Sideboard",
    category: "dining",
    widthMeters: 1.65,
    depthMeters: 0.46,
    heightMeters: 0.82,
    defaultColor: "#6B4423",
    defaultMaterialId: "furn-oak",
    shapeHint: "cabinet",
  },

  // Decor
  {
    id: "indoor-plant",
    name: "Fiddle Leaf Planter",
    category: "decor",
    widthMeters: 0.55,
    depthMeters: 0.55,
    heightMeters: 1.35,
    defaultColor: "#15803D",
    defaultMaterialId: "furn-ceramic",
    shapeHint: "plant",
  },
];

export function getCatalogItem(catalogId: string): FurnitureCatalogItem {
  return (
    FURNITURE_CATALOG.find((c) => c.id === catalogId) ?? FURNITURE_CATALOG[0]
  );
}

export function catalogDimensionsInUnit(
  item: FurnitureCatalogItem,
  unit: MeasurementUnit
) {
  return {
    width: Number(fromMeters(item.widthMeters, unit).toFixed(2)),
    depth: Number(fromMeters(item.depthMeters, unit).toFixed(2)),
    height: Number(fromMeters(item.heightMeters, unit).toFixed(2)),
  };
}
