import { NextResponse } from "next/server";
import crypto from "crypto";
import {
  createProjectInDb,
  getProjectById,
} from "@/lib/database/projectService";

export const dynamic = "force-dynamic";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await getProjectById(id);
    if (!existing) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const newId = `proj-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const clonedPlan = {
      ...existing.planJson,
      id: newId,
      name: `${existing.name} (Copy)`,
      metadata: {
        ...existing.planJson.metadata,
        createdAt: now,
        updatedAt: now,
      },
    };

    const row = await createProjectInDb(clonedPlan);
    return NextResponse.json({ project: row }, { status: 201 });
  } catch (err) {
    console.error("POST /api/projects/[id]/duplicate error:", err);
    return NextResponse.json(
      { error: "Failed to duplicate project" },
      { status: 500 }
    );
  }
}
