import type { FurnitureItem, HousePlan, Point2D } from "@/types/architecture";

export type RoomMetric =
  | {
      kind: "daylight";
      title: string;
      hoursPerDay: number;
      peakLux: number;
      hourlyCurve: number[];
    }
  | {
      kind: "acoustics";
      title: string;
      ambientDb: number;
      stcRating: number;
      waveform: number[];
    }
  | {
      kind: "airflow";
      title: string;
      flowM3h: number;
      crossVentilation: boolean;
      zones: { label: string; value: number }[];
    }
  | {
      kind: "kitchen_triangle";
      title: string;
      sinkToStoveFt: number;
      stoveToFridgeFt: number;
      fridgeToSinkFt: number;
      totalPerimeterFt: number;
      efficiencyLabel: string;
    }
  | {
      kind: "ventilation";
      title: string;
      ach: number;
      humidityPercent: number;
      trend: number[];
    }
  | {
      kind: "custom";
      title: string;
      primaryValue: string;
      subtitle: string;
      bars: { label: string; value: number }[];
    };

export interface PresentationMetadata {
  totalArea: number;
  ceilingHeight: number;
  totalRooms: number;
  overallScore: number;
  radarMetrics: {
    daylight: number;
    airflow: number;
    acoustics: number;
    privacy: number;
    circulation: number;
    comfort: number;
  };
}

export interface PresentationRoom {
  id: string;
  floorId: string;
  floorName: string;
  elevation: number;
  index: string;
  name: string;
  type: string;
  polygon2D: Point2D[];
  wallHeight: number;
  area: number;
  dimensions: {
    width: number;
    length: number;
  };
  orientation: string;
  summary: string;
  furnitureItems: FurnitureItem[];
  cameraTarget: [number, number, number];
  metric: RoomMetric;
}

export interface PresentationHousePlan {
  id: string;
  name: string;
  sourcePlan: HousePlan;
  metadata: PresentationMetadata;
  rooms: PresentationRoom[];
}
