import React from "react";
import { getProjectById } from "@/lib/database/projectService";
import { PresentationStandaloneClient } from "@/components/presentation/PresentationStandaloneClient";

export const dynamic = "force-dynamic";

export default async function PresentationPage({
  searchParams,
}: {
  searchParams: Promise<{ projectId?: string }>;
}) {
  const { projectId } = await searchParams;
  const row = projectId ? await getProjectById(projectId) : null;

  return <PresentationStandaloneClient projectPlan={row?.planJson ?? null} />;
}
