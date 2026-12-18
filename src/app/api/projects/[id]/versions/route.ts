import { NextResponse } from "next/server";
import {
  createProjectVersion,
  getProjectById,
  listProjectVersions,
  updateProjectInDb,
} from "@/lib/database/projectService";
import { housePlanSchema } from "@/lib/validation/housePlanSchema";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const versions = await listProjectVersions(id);
    return NextResponse.json({ versions });
  } catch (err) {
    console.error("GET /api/projects/[id]/versions error:", err);
    return NextResponse.json(
      { error: "Failed to load versions" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const project = await getProjectById(id);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const body = await request.json();

    // Restore version by versionId
    if (typeof body.restoreVersionId === "string") {
      const versions = await listProjectVersions(id);
      const target = versions.find((v) => v.id === body.restoreVersionId);
      if (!target) {
        return NextResponse.json(
          { error: "Version not found" },
          { status: 404 }
        );
      }
      const restored = await updateProjectInDb(id, target.planJson);
      return NextResponse.json({ project: restored, restoredVersion: target });
    }

    const parsed = housePlanSchema.safeParse(body.planJson ?? project.planJson);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid plan snapshot" },
        { status: 400 }
      );
    }

    const label =
      typeof body.label === "string" && body.label.trim()
        ? body.label.trim().slice(0, 80)
        : "Manual Checkpoint";

    const version = await createProjectVersion(id, label, parsed.data);
    return NextResponse.json({ version }, { status: 201 });
  } catch (err) {
    console.error("POST /api/projects/[id]/versions error:", err);
    return NextResponse.json(
      { error: "Failed to manage project versions" },
      { status: 500 }
    );
  }
}
