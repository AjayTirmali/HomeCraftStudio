import React from "react";
import { notFound } from "next/navigation";
import { getProjectById } from "@/lib/database/projectService";
import { HomeCraftWorkspace } from "@/components/editor/HomeCraftWorkspace";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import type { WorkspaceTab } from "@/store/editorStore";

export const dynamic = "force-dynamic";

const VALID_TABS = new Set<WorkspaceTab>([
  "split",
  "2d",
  "3d",
  "walk",
  "interior",
  "exterior",
  "presentation",
]);

export default async function EditorProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const { tab } = await searchParams;
  const project = await getProjectById(id);

  if (!project) {
    notFound();
  }

  const initialTab =
    tab && VALID_TABS.has(tab as WorkspaceTab)
      ? (tab as WorkspaceTab)
      : "split";

  return (
    <ErrorBoundary>
      <HomeCraftWorkspace
        initialPlan={project.planJson}
        initialTab={initialTab}
      />
    </ErrorBoundary>
  );
}
