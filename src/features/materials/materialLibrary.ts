export interface MaterialDefinition {
  id: string;
  name: string;
  category: "wall" | "floor" | "ceiling" | "exterior" | "roof" | "furniture";
  color: string;
  roughness: number;
  metalness: number;
  pattern:
    | "solid"
    | "wood-plank"
    | "tile-grid"
    | "marble-vein"
    | "brick"
    | "stone"
    | "concrete"
    | "fabric"
    | "slat";
  repeatScale?: number;
}

export const MATERIAL_LIBRARY: MaterialDefinition[] = [
  // Wall Materials
  {
    id: "wall-plaster-warm",
    name: "Warm Matte Plaster",
    category: "wall",
    color: "#F3EFEA",
    roughness: 0.85,
    metalness: 0.02,
    pattern: "solid",
  },
  {
    id: "wall-plaster-cool",
    name: "Architectural Cool White",
    category: "wall",
    color: "#EDF2F7",
    roughness: 0.82,
    metalness: 0.02,
    pattern: "solid",
  },
  {
    id: "wall-sage",
    name: "Sage Accent Plaster",
    category: "wall",
    color: "#CBD5C0",
    roughness: 0.84,
    metalness: 0.02,
    pattern: "solid",
  },
  {
    id: "wall-charcoal",
    name: "Charcoal Feature Wall",
    category: "wall",
    color: "#334155",
    roughness: 0.78,
    metalness: 0.05,
    pattern: "solid",
  },
  {
    id: "wall-wood-slat",
    name: "Oak Acoustic Slats",
    category: "wall",
    color: "#9C6B43",
    roughness: 0.65,
    metalness: 0.05,
    pattern: "slat",
    repeatScale: 3,
  },
  {
    id: "wall-concrete",
    name: "Exposed Concrete",
    category: "wall",
    color: "#94A3B8",
    roughness: 0.9,
    metalness: 0.04,
    pattern: "concrete",
    repeatScale: 2,
  },

  // Floor Materials
  {
    id: "floor-oak",
    name: "Natural White Oak",
    category: "floor",
    color: "#C49A6C",
    roughness: 0.48,
    metalness: 0.04,
    pattern: "wood-plank",
    repeatScale: 4,
  },
  {
    id: "floor-walnut",
    name: "Dark Walnut Parquet",
    category: "floor",
    color: "#6B4423",
    roughness: 0.42,
    metalness: 0.05,
    pattern: "wood-plank",
    repeatScale: 4,
  },
  {
    id: "floor-marble",
    name: "Calacatta Marble",
    category: "floor",
    color: "#F1F5F9",
    roughness: 0.22,
    metalness: 0.08,
    pattern: "marble-vein",
    repeatScale: 2,
  },
  {
    id: "floor-porcelain-tile",
    name: "Porcelain Matte Tile",
    category: "floor",
    color: "#CBD5E1",
    roughness: 0.55,
    metalness: 0.05,
    pattern: "tile-grid",
    repeatScale: 5,
  },
  {
    id: "floor-terracotta",
    name: "Terracotta Ceramic",
    category: "floor",
    color: "#B4654A",
    roughness: 0.7,
    metalness: 0.02,
    pattern: "tile-grid",
    repeatScale: 6,
  },
  {
    id: "floor-carpet-beige",
    name: "Woven Wool Carpet",
    category: "floor",
    color: "#D6CFC7",
    roughness: 0.95,
    metalness: 0.0,
    pattern: "fabric",
    repeatScale: 6,
  },

  // Ceiling Materials
  {
    id: "ceiling-white",
    name: "Matte Gypsum White",
    category: "ceiling",
    color: "#F8FAFC",
    roughness: 0.9,
    metalness: 0.0,
    pattern: "solid",
  },
  {
    id: "ceiling-timber",
    name: "Cedar Timber Soffit",
    category: "ceiling",
    color: "#A47148",
    roughness: 0.62,
    metalness: 0.04,
    pattern: "wood-plank",
    repeatScale: 3,
  },

  // Exterior Materials
  {
    id: "ext-stucco-white",
    name: "Architectural Stucco",
    category: "exterior",
    color: "#EAE6DF",
    roughness: 0.88,
    metalness: 0.02,
    pattern: "concrete",
    repeatScale: 3,
  },
  {
    id: "ext-brick-red",
    name: "Heritage Clay Brick",
    category: "exterior",
    color: "#8E443D",
    roughness: 0.86,
    metalness: 0.03,
    pattern: "brick",
    repeatScale: 4,
  },
  {
    id: "ext-stone-slate",
    name: "Stacked Slate Stone",
    category: "exterior",
    color: "#57606F",
    roughness: 0.85,
    metalness: 0.05,
    pattern: "stone",
    repeatScale: 3,
  },
  {
    id: "ext-wood-cladding",
    name: "Thermowood Cladding",
    category: "exterior",
    color: "#8C5A32",
    roughness: 0.68,
    metalness: 0.03,
    pattern: "slat",
    repeatScale: 4,
  },
  {
    id: "ext-concrete-dark",
    name: "Board-Formed Concrete",
    category: "exterior",
    color: "#64748B",
    roughness: 0.85,
    metalness: 0.06,
    pattern: "concrete",
    repeatScale: 3,
  },

  // Roof Materials
  {
    id: "roof-terracotta-tile",
    name: "Terracotta Roof Tile",
    category: "roof",
    color: "#9A4635",
    roughness: 0.72,
    metalness: 0.04,
    pattern: "tile-grid",
    repeatScale: 6,
  },
  {
    id: "roof-standing-seam",
    name: "Standing Seam Zinc",
    category: "roof",
    color: "#3B4252",
    roughness: 0.35,
    metalness: 0.65,
    pattern: "slat",
    repeatScale: 5,
  },
  {
    id: "roof-cool-membrane",
    name: "Cool Roof Membrane",
    category: "roof",
    color: "#CBD5E1",
    roughness: 0.8,
    metalness: 0.05,
    pattern: "concrete",
    repeatScale: 3,
  },

  // Furniture Finishes
  {
    id: "furn-linen",
    name: "Woven Linen",
    category: "furniture",
    color: "#D8D2C8",
    roughness: 0.9,
    metalness: 0.0,
    pattern: "fabric",
  },
  {
    id: "furn-leather",
    name: "Cognac Leather",
    category: "furniture",
    color: "#8B5A2B",
    roughness: 0.45,
    metalness: 0.06,
    pattern: "solid",
  },
  {
    id: "furn-oak",
    name: "Finished Oak",
    category: "furniture",
    color: "#B6895B",
    roughness: 0.5,
    metalness: 0.05,
    pattern: "wood-plank",
  },
  {
    id: "furn-steel",
    name: "Brushed Steel",
    category: "furniture",
    color: "#94A3B8",
    roughness: 0.28,
    metalness: 0.85,
    pattern: "solid",
  },
  {
    id: "furn-ceramic",
    name: "Glazed Ceramic",
    category: "furniture",
    color: "#F8FAFC",
    roughness: 0.18,
    metalness: 0.1,
    pattern: "solid",
  },
];

export function getMaterialById(id?: string): MaterialDefinition {
  return (
    MATERIAL_LIBRARY.find((m) => m.id === id) ??
    MATERIAL_LIBRARY[0]
  );
}
