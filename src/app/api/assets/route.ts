import { NextResponse } from "next/server";
import crypto from "crypto";
import { db } from "@/db";
import { customAssets } from "@/db/schema";
import { listCustomAssets } from "@/lib/database/projectService";
import { z } from "zod";

export const dynamic = "force-dynamic";

const assetCreateSchema = z.object({
  projectId: z.string().optional(),
  name: z.string().trim().min(1).max(100),
  category: z.enum([
    "living",
    "bedroom",
    "kitchen",
    "bathroom",
    "dining",
    "decor",
    "custom",
  ]),
  format: z.enum(["glb", "gltf", "procedural"]).default("glb"),
  fileSizeBytes: z.number().int().min(0).max(25_000_000), // 25MB limit
  dimensions: z.object({
    width: z.number().positive().max(50),
    depth: z.number().positive().max(50),
    height: z.number().positive().max(50),
  }),
  metadata: z.record(z.string(), z.unknown()).default({}),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId") ?? undefined;
    const assets = await listCustomAssets(projectId);
    return NextResponse.json({ assets });
  } catch (err) {
    console.error("GET /api/assets error:", err);
    return NextResponse.json(
      { error: "Failed to load assets" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = assetCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Asset validation failed (size, dimensions, or format)",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const [created] = await db
      .insert(customAssets)
      .values({
        id: `asset-${crypto.randomUUID().slice(0, 8)}`,
        projectId: parsed.data.projectId ?? null,
        name: parsed.data.name,
        category: parsed.data.category,
        format: parsed.data.format,
        fileSizeBytes: parsed.data.fileSizeBytes,
        dimensions: parsed.data.dimensions,
        metadata: parsed.data.metadata,
      })
      .returning();

    return NextResponse.json({ asset: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/assets error:", err);
    return NextResponse.json(
      { error: "Failed to register asset" },
      { status: 500 }
    );
  }
}
