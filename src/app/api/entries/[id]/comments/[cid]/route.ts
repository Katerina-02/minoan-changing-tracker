import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; cid: string }> }
) {
  const { id, cid } = await params;
  await db.entryComment.deleteMany({ where: { id: cid, entryId: id } });
  return NextResponse.json({ ok: true });
}
