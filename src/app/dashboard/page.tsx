import React from "react";
import { listAllProjects } from "@/lib/database/projectService";
import {
  DashboardClient,
  type DashboardProjectItem,
} from "@/components/dashboard/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const rows = await listAllProjects();
  const serialized: DashboardProjectItem[] = rows.map((r) => ({
    id: r.id,
    name: r.name,
    buildingType: r.buildingType,
    plotWidth: r.plotWidth,
    plotLength: r.plotLength,
    measurementUnit: r.measurementUnit,
    totalFloors: r.totalFloors,
    ceilingHeight: r.ceilingHeight,
    totalArea: r.totalArea,
    thumbnailData: r.thumbnailData,
    updatedAt: r.updatedAt.toISOString(),
    planJson: r.planJson,
  }));

  return <DashboardClient initialProjects={serialized} />;
}
