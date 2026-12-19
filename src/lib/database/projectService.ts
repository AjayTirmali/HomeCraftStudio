import { db, hasDatabase } from "@/db";
import { customAssets, projects, projectVersions } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { createHousePlanFromTemplate } from "@/features/project-management/templates";
import type { HousePlan } from "@/types/architecture";
import crypto from "crypto";

type ProjectRow = typeof projects.$inferSelect;
type ProjectVersionRow = typeof projectVersions.$inferSelect;
type CustomAssetRow = typeof customAssets.$inferSelect;

// ---------------------------------------------------------------------------
// Postgres mode: auto-create tables on first use so the app works with a
// fresh DATABASE_URL and no manual `drizzle-kit push` step.
// ---------------------------------------------------------------------------
let schemaPromise: Promise<void> | null = null;

async function ensureSchema() {
  if (!hasDatabase || !db) return;
  schemaPromise ??= (async () => {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        building_type TEXT NOT NULL DEFAULT 'villa',
        plot_width DOUBLE PRECISION NOT NULL DEFAULT 40,
        plot_length DOUBLE PRECISION NOT NULL DEFAULT 60,
        measurement_unit TEXT NOT NULL DEFAULT 'ft',
        total_floors INTEGER NOT NULL DEFAULT 2,
        ceiling_height DOUBLE PRECISION NOT NULL DEFAULT 10,
        total_area DOUBLE PRECISION NOT NULL DEFAULT 0,
        plan_json JSONB NOT NULL,
        thumbnail_data TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS project_versions (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        version_number INTEGER NOT NULL,
        label TEXT NOT NULL,
        plan_json JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS custom_assets (
        id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        format TEXT NOT NULL DEFAULT 'glb',
        file_size_bytes INTEGER NOT NULL DEFAULT 0,
        dimensions JSONB NOT NULL,
        metadata JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
  })();
  await schemaPromise;
}

// ---------------------------------------------------------------------------
// In-memory fallback store (demo mode, used when DATABASE_URL is unset).
// Seeded with the same sample project as Postgres mode. Data lives for the
// lifetime of the server instance — set DATABASE_URL for persistence.
// ---------------------------------------------------------------------------
const globalForMemory = globalThis as typeof globalThis & {
  __homecraftMemoryStore?: {
    projects: Map<string, ProjectRow>;
    versions: Map<string, ProjectVersionRow[]>;
    assets: Map<string, CustomAssetRow>;
  };
};

const memoryStore = (globalForMemory.__homecraftMemoryStore ??= {
  projects: new Map<string, ProjectRow>(),
  versions: new Map<string, ProjectVersionRow[]>(),
  assets: new Map<string, CustomAssetRow>(),
});

function buildSeedProject(): { plan: HousePlan; row: ProjectRow } {
  const plan = createHousePlanFromTemplate({
    id: "proj-skyline-villa",
    name: "Skyline Modern Villa",
    plotWidth: 50,
    plotLength: 60,
    measurementUnit: "ft",
    totalFloors: 2,
    buildingType: "villa",
    ceilingHeight: 10,
    templateId: "modern-villa",
  });
  const now = new Date();
  const row: ProjectRow = {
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
    thumbnailData: null,
    createdAt: now,
    updatedAt: now,
  };
  return { plan, row };
}

function memoryEnsureSeed() {
  if (memoryStore.projects.size > 0) return;
  const { plan, row } = buildSeedProject();
  memoryStore.projects.set(row.id, row);
  memoryStore.versions.set(row.id, [
    {
      id: crypto.randomUUID(),
      projectId: row.id,
      versionNumber: 1,
      label: "Initial Architectural Baseline",
      planJson: plan,
      createdAt: new Date(),
    },
  ]);
}

function memoryListAllProjects() {
  memoryEnsureSeed();
  return [...memoryStore.projects.values()].sort(
    (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()
  );
}

function memoryGetProjectById(id: string) {
  // Seed on cold serverless instances so direct links (e.g. /editor/<id>)
  // work even when this instance has not served a list request yet.
  memoryEnsureSeed();
  return memoryStore.projects.get(id) ?? null;
}

function memoryCreateProject(plan: HousePlan): ProjectRow {
  const now = new Date();
  const row: ProjectRow = {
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
    thumbnailData: null,
    createdAt: now,
    updatedAt: now,
  };
  memoryStore.projects.set(row.id, row);
  memoryStore.versions.set(row.id, [
    {
      id: crypto.randomUUID(),
      projectId: row.id,
      versionNumber: 1,
      label: "Created Project",
      planJson: plan,
      createdAt: now,
    },
  ]);
  return row;
}

function memoryUpdateProject(
  id: string,
  plan: HousePlan,
  thumbnailData?: string | null
): ProjectRow | null {
  const existing = memoryStore.projects.get(id);
  if (!existing) return null;
  const updatedPlan: HousePlan = {
    ...plan,
    id,
    metadata: {
      ...plan.metadata,
      updatedAt: new Date().toISOString(),
    },
  };
  const row: ProjectRow = {
    ...existing,
    name: updatedPlan.name,
    buildingType: updatedPlan.metadata.buildingType,
    plotWidth: updatedPlan.metadata.plotWidth,
    plotLength: updatedPlan.metadata.plotLength,
    measurementUnit: updatedPlan.metadata.measurementUnit,
    totalFloors: updatedPlan.floors.length,
    ceilingHeight: updatedPlan.metadata.ceilingHeight,
    totalArea: updatedPlan.metadata.totalArea,
    planJson: updatedPlan,
    thumbnailData:
      thumbnailData !== undefined ? thumbnailData : existing.thumbnailData,
    updatedAt: new Date(),
  };
  memoryStore.projects.set(id, row);
  return row;
}

function memoryDeleteProject(id: string): ProjectRow | null {
  const existing = memoryStore.projects.get(id);
  if (!existing) return null;
  memoryStore.projects.delete(id);
  memoryStore.versions.delete(id);
  for (const [assetId, asset] of memoryStore.assets) {
    if (asset.projectId === id) memoryStore.assets.delete(assetId);
  }
  return existing;
}

function memoryListVersions(projectId: string): ProjectVersionRow[] {
  return [...(memoryStore.versions.get(projectId) ?? [])].sort(
    (a, b) => b.versionNumber - a.versionNumber
  );
}

function memoryCreateVersion(
  projectId: string,
  label: string,
  plan: HousePlan
): ProjectVersionRow {
  const existing = memoryListVersions(projectId);
  const version: ProjectVersionRow = {
    id: crypto.randomUUID(),
    projectId,
    versionNumber: (existing[0]?.versionNumber ?? 0) + 1,
    label,
    planJson: plan,
    createdAt: new Date(),
  };
  memoryStore.versions.set(projectId, [...existing, version]);
  return version;
}

function memoryListAssets(projectId?: string): CustomAssetRow[] {
  return [...memoryStore.assets.values()]
    .filter((a) => !projectId || a.projectId === projectId)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

function memoryCreateAsset(input: {
  projectId?: string | null;
  name: string;
  category: string;
  format: string;
  fileSizeBytes: number;
  dimensions: { width: number; depth: number; height: number };
  metadata: Record<string, unknown>;
}): CustomAssetRow {
  const row: CustomAssetRow = {
    id: `asset-${crypto.randomUUID().slice(0, 8)}`,
    projectId: input.projectId ?? null,
    name: input.name,
    category: input.category,
    format: input.format,
    fileSizeBytes: input.fileSizeBytes,
    dimensions: input.dimensions,
    metadata: input.metadata,
    createdAt: new Date(),
  };
  memoryStore.assets.set(row.id, row);
  return row;
}

// ---------------------------------------------------------------------------
// Public API — Postgres when DATABASE_URL is set, in-memory otherwise.
// ---------------------------------------------------------------------------
export async function ensureSeedProjectIfEmpty() {
  if (!hasDatabase || !db) {
    memoryEnsureSeed();
    return;
  }
  await ensureSchema();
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
  if (!hasDatabase || !db) return memoryListAllProjects();
  await ensureSchema();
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
  if (!hasDatabase || !db) return memoryGetProjectById(id);
  await ensureSchema();
  const rows = await db
    .select()
    .from(projects)
    .where(eq(projects.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function createProjectInDb(plan: HousePlan) {
  if (!hasDatabase || !db) return memoryCreateProject(plan);
  await ensureSchema();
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
  if (!hasDatabase || !db) return memoryUpdateProject(id, plan, thumbnailData);
  await ensureSchema();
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
  if (!hasDatabase || !db) return memoryDeleteProject(id);
  await ensureSchema();
  const [deleted] = await db
    .delete(projects)
    .where(eq(projects.id, id))
    .returning();
  return deleted ?? null;
}

export async function listProjectVersions(projectId: string) {
  if (!hasDatabase || !db) return memoryListVersions(projectId);
  await ensureSchema();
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
  if (!hasDatabase || !db) return memoryCreateVersion(projectId, label, plan);
  await ensureSchema();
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
  if (!hasDatabase || !db) return memoryListAssets(projectId);
  await ensureSchema();
  if (projectId) {
    return db
      .select()
      .from(customAssets)
      .where(eq(customAssets.projectId, projectId))
      .orderBy(desc(customAssets.createdAt));
  }
  return db.select().from(customAssets).orderBy(desc(customAssets.createdAt));
}

export async function createCustomAsset(input: {
  projectId?: string | null;
  name: string;
  category: string;
  format: string;
  fileSizeBytes: number;
  dimensions: { width: number; depth: number; height: number };
  metadata: Record<string, unknown>;
}) {
  if (!hasDatabase || !db) return memoryCreateAsset(input);
  await ensureSchema();
  const [created] = await db
    .insert(customAssets)
    .values({
      id: `asset-${crypto.randomUUID().slice(0, 8)}`,
      projectId: input.projectId ?? null,
      name: input.name,
      category: input.category,
      format: input.format,
      fileSizeBytes: input.fileSizeBytes,
      dimensions: input.dimensions,
      metadata: input.metadata,
    })
    .returning();
  return created;
}
