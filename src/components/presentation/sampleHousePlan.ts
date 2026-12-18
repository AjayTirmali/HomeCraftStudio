import { createHousePlanFromTemplate } from "@/features/project-management/templates";
import { adaptHousePlanToPresentation } from "./presentationAdapter";
import type { PresentationHousePlan } from "./presentation.types";

export const SAMPLE_SOURCE_HOUSE_PLAN = createHousePlanFromTemplate({
  id: "sample-presentation-villa",
  name: "Horizon Atrium Residence",
  plotWidth: 50,
  plotLength: 60,
  measurementUnit: "ft",
  totalFloors: 2,
  buildingType: "villa",
  ceilingHeight: 10,
  templateId: "modern-villa",
});

export const sampleHousePlan: PresentationHousePlan =
  adaptHousePlanToPresentation(SAMPLE_SOURCE_HOUSE_PLAN);
