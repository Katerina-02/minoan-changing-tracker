import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const clean = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

// Edits one row of the member database.
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const existing = await db.member.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const data: Record<string, string | null> = {};
  if ("lastName" in body) {
    const last = typeof body.lastName === "string" ? body.lastName.trim() : "";
    if (!last) return NextResponse.json({ error: "lastName is required" }, { status: 400 });
    data.lastName = last;
  }
  if ("firstName" in body) data.firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
  for (const f of ["supplyNumber", "projectLabel", "afm", "phone1", "phone2", "email"] as const) {
    if (f in body) data[f] = clean(body[f]);
  }

  const row = await db.member.update({ where: { id }, data });
  return NextResponse.json(row);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await db.member.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}
