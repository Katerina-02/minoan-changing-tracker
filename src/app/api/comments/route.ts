import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// Every comment, oldest first — the page groups them by request.
export async function GET() {
  const rows = await db.entryComment.findMany({ orderBy: { at: "asc" } });
  return NextResponse.json(rows, { headers: { "Cache-Control": "no-store" } });
}
