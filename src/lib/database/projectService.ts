import { db } from "@/db";
import { customAssets, projects, projectVersions } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { createHousePlanFromTemplate } from "@/features/project-management/templates";
import type { HousePlan } from "@/types/architecture";
import crypto from "crypto";

export async function ensureSeedProjectIfEmpty() {
  const existing = await db
    .select({ id: projects.id })
    .from(projects)
    .limit(1);

  if (existing.length > 0) return;

  const sampleId = "proj-skyline-villa";
  const plan = createHousePlanFromTemplate({
    id: sampleId,
    name: "Skyline Modern Villa",
    plotWidth: 50,
    plotLength: 60,
    measurementUnit: "ft",
    totalFloors: 2,
    buildingType: "villa",
    ceilingHeight: 10,
    templateId: "modern-villa",
  });

  await db.insert(projects).values({
    id: sampleId,
    name: plan.name,
    buildingType: plan.metadata.buildingType,
    plotWidth: plan.metadata.plotWidth,
    plotLength: plan.metadata.plotLength,
    measurementUnit: plan.metadata.measurementUnit,
    totalFloors: plan.metadata.totalFloors,
    ceilingHeight: plan.metadata.ceilingHeight,
    totalArea: plan.metadata.totalArea,
    planJson: plan,
  });

  await db.insert(projectVersions).values({
    id: crypto.randomUUID(),
    projectId: sampleId,
    versionNumber: 1,
    label: "Initial Architectural Baseline",
    planJson: plan,
  });
}

export async function listAllProjects() {
  await ensureSeedProjectIfEmpty();
  return db
    .select({
      id: projects.id,
      name: projects.name,
      buildingType: projects.buildingType,
      plotWidth: projects.plotWidth,
      plotLength: projects.plotLength,
      measurementUnit: projects.measurementUnit,
      totalFloors: projects.totalFloors,
      ceilingHeight: projects.ceilingHeight,
      totalArea: projects.totalArea,
      thumbnailData: projects.thumbnailData,
      createdAt: projects.createdAt,
      updatedAt: projects.updatedAt,
      planJson: projects.planJson,
    })
    .from(projects)
    .orderBy(desc(projects.updatedAt));
}

export async function getProjectById(id: string) {
  const rows = await db
    .select()
    .from(projects)
    .where(eq(projects.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function createProjectInDb(plan: HousePlan) {
  const [inserted] = await db
    .insert(projects)
    .values({
      id: plan.id,
      name: plan.name,
      buildingType: plan.metadata.buildingType,
      plotWidth: plan.metadata.plotWidth,
      plotLength: plan.metadata.plotLength,
      measurementUnit: plan.metadata.measurementUnit,
      totalFloors: plan.metadata.totalFloors,
      ceilingHeight: plan.metadata.ceilingHeight,
      totalArea: plan.metadata.totalArea,
      planJson: plan,
    })
    .returning();

  await db.insert(projectVersions).values({
    id: crypto.randomUUID(),
    projectId: plan.id,
    versionNumber: 1,
    label: "Created Project",
    planJson: plan,
  });

  return inserted;
}

export async function updateProjectInDb(
  id: string,
  plan: HousePlan,
  thumbnailData?: string | null
) {
  const updatedPlan: HousePlan = {
    ...plan,
    id,
    metadata: {
      ...plan.metadata,
      updatedAt: new Date().toISOString(),
    },
  };

  const updatePayload: Partial<typeof projects.$inferInsert> = {
    name: updatedPlan.name,
    buildingType: updatedPlan.metadata.buildingType,
    plotWidth: updatedPlan.metadata.plotWidth,
    plotLength: updatedPlan.metadata.plotLength,
    measurementUnit: updatedPlan.metadata.measurementUnit,
    totalFloors: updatedPlan.floors.length,
    ceilingHeight: updatedPlan.metadata.ceilingHeight,
    totalArea: updatedPlan.metadata.totalArea,
    planJson: updatedPlan,
    updatedAt: new Date(),
  };

  if (thumbnailData !== undefined) {
    updatePayload.thumbnailData = thumbnailData;
  }

  const [row] = await db
    .update(projects)
    .set(updatePayload)
    .where(eq(projects.id, id))
    .returning();

  return row ?? null;
}

export async function deleteProjectInDb(id: string) {
  const [deleted] = await db
    .delete(projects)
    .where(eq(projects.id, id))
    .returning();
  return deleted ?? null;
}

export async function listProjectVersions(projectId: string) {
  return db
    .select()
    .from(projectVersions)
    .where(eq(projectVersions.projectId, projectId))
    .orderBy(desc(projectVersions.versionNumber));
}

export async function createProjectVersion(
  projectId: string,
  label: string,
  plan: HousePlan
) {
  const existing = await listProjectVersions(projectId);
  const nextNumber = (existing[0]?.versionNumber ?? 0) + 1;
  const [created] = await db
    .insert(projectVersions)
    .values({
      id: crypto.randomUUID(),
      projectId,
      versionNumber: nextNumber,
      label,
      planJson: plan,
    })
    .returning();
  return created;
}

export async function listCustomAssets(projectId?: string) {
  if (projectId) {
    return db
      .select()
      .from(customAssets)
      .where(eq(customAssets.projectId, projectId))
      .orderBy(desc(customAssets.createdAt));
  }
  return db.select().from(customAssets).orderBy(desc(customAssets.createdAt));
}
