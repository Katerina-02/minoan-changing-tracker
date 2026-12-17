import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getSession();
  const body = await request.json();
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) return NextResponse.json({ error: "text is required" }, { status: 400 });
  if (text.length > 4000) return NextResponse.json({ error: "comment too long" }, { status: 400 });

  const entry = await db.entry.findUnique({ where: { id }, select: { id: true } });
  if (!entry) return NextResponse.json({ error: "Entry not found" }, { status: 404 });

  const row = await db.entryComment.create({
    data: { entryId: id, byEmail: session?.email ?? null, text },
  });
  return NextResponse.json(row);
}
