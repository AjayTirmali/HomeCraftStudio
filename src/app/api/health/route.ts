import { db, hasDatabase } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!hasDatabase || !db) {
    // Demo mode: in-memory store, always healthy.
    return Response.json({ ok: true, storage: "memory" });
  }
  try {
    await db.execute(sql`select 1`);
    return Response.json({ ok: true, storage: "postgres" });
  } catch {
    return Response.json({ ok: false, storage: "postgres" }, { status: 500 });
  }
}
