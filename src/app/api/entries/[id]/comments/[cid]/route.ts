import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Only the person who wrote a comment can change its text.
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; cid: string }> }
) {
  const { id, cid } = await params;
  const session = await getSession();
  if (!session?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) return NextResponse.json({ error: "text is required" }, { status: 400 });
  if (text.length > 4000) return NextResponse.json({ error: "comment too long" }, { status: 400 });

  const existing = await db.entryComment.findFirst({ where: { id: cid, entryId: id } });
  if (!existing) return NextResponse.json({ error: "Comment not found" }, { status: 404 });
  if ((existing.byEmail || "").toLowerCase() !== session.email.toLowerCase()) {
    return NextResponse.json({ error: "Only the author can edit this comment" }, { status: 403 });
  }

  if (existing.text === text) return NextResponse.json(existing);
  const row = await db.entryComment.update({
    where: { id: cid },
    data: { text, editedAt: new Date() },
  });
  return NextResponse.json(row);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; cid: string }> }
) {
  const { id, cid } = await params;
  await db.entryComment.deleteMany({ where: { id: cid, entryId: id } });
  return NextResponse.json({ ok: true });
}
