import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const events = await db.entryEvent.findMany({
    where: { entryId: id },
    orderBy: { at: "asc" },
  });
  return NextResponse.json(events, { headers: { "Cache-Control": "no-store" } });
}
