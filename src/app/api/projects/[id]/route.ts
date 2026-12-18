import { NextResponse } from "next/server";
import {
  deleteProjectInDb,
  getProjectById,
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
    const project = await getProjectById(id);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    return NextResponse.json({ project });
  } catch (err) {
    console.error("GET /api/projects/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to load project" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await getProjectById(id);
    if (!existing) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const body = await request.json();

    // Rename-only shortcut
    if (typeof body.name === "string" && !body.planJson) {
      const cleanName = body.name.trim().slice(0, 100);
      if (!cleanName) {
        return NextResponse.json(
          { error: "Project name cannot be empty" },
          { status: 400 }
        );
      }
      const updatedPlan = {
        ...existing.planJson,
        name: cleanName,
      };
      const row = await updateProjectInDb(id, updatedPlan);
      return NextResponse.json({ project: row });
    }

    const parsed = housePlanSchema.safeParse(body.planJson);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid HousePlan payload",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const row = await updateProjectInDb(
      id,
      parsed.data,
      typeof body.thumbnailData === "string" ? body.thumbnailData : undefined
    );
    return NextResponse.json({ project: row });
  } catch (err) {
    console.error("PATCH /api/projects/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update project" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const deleted = await deleteProjectInDb(id);
    if (!deleted) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, id: deleted.id });
  } catch (err) {
    console.error("DELETE /api/projects/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete project" },
      { status: 500 }
    );
  }
}
