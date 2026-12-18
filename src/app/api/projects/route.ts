import { NextResponse } from "next/server";
import crypto from "crypto";
import {
  createProjectInDb,
  listAllProjects,
} from "@/lib/database/projectService";
import {
  createProjectInputSchema,
  housePlanSchema,
} from "@/lib/validation/housePlanSchema";
import { createHousePlanFromTemplate } from "@/features/project-management/templates";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await listAllProjects();
    return NextResponse.json({ projects: rows });
  } catch (err) {
    console.error("GET /api/projects error:", err);
    return NextResponse.json(
      { error: "Failed to load projects" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Support importing a full HousePlan JSON directly
    if (body?.importedPlan) {
      const parsedImport = housePlanSchema.safeParse(body.importedPlan);
      if (!parsedImport.success) {
        return NextResponse.json(
          {
            error: "Invalid imported HousePlan JSON",
            details: parsedImport.error.flatten(),
          },
          { status: 400 }
        );
      }
      const newId = `proj-${crypto.randomUUID().slice(0, 8)}`;
      const imported = {
        ...parsedImport.data,
        id: newId,
        name: (body.name || parsedImport.data.name).slice(0, 100),
        metadata: {
          ...parsedImport.data.metadata,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      };
      const row = await createProjectInDb(imported);
      return NextResponse.json({ project: row }, { status: 201 });
    }

    const parsed = createProjectInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid project configuration",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const newId = `proj-${crypto.randomUUID().slice(0, 8)}`;
    const plan = createHousePlanFromTemplate({
      id: newId,
      ...parsed.data,
    });

    const row = await createProjectInDb(plan);
    return NextResponse.json({ project: row }, { status: 201 });
  } catch (err) {
    console.error("POST /api/projects error:", err);
    return NextResponse.json(
      { error: "Failed to create project" },
      { status: 500 }
    );
  }
}
