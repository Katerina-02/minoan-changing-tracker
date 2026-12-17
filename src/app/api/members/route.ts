import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

// Never let the platform or a browser cache a stale response.
export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await db.member.findMany({ orderBy: { lastName: "asc" } });
  return NextResponse.json(rows, { headers: { "Cache-Control": "no-store" } });
}

// Appends ONE new row (new supply/ΑΦΜ/contact combination). Existing rows
// are never modified here — new information always becomes a new row.
export async function POST(request: NextRequest) {
  const session = await getSession();
  const body = await request.json();

  if (!body.id || !body.lastName) {
    return NextResponse.json({ error: "id and lastName are required" }, { status: 400 });
  }

  const clean = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

  const row = await db.member.create({
    data: {
      id: body.id,
      supplyNumber: clean(body.supplyNumber),
      projectLabel: clean(body.projectLabel),
      lastName: String(body.lastName).trim(),
      firstName: typeof body.firstName === "string" ? body.firstName.trim() : "",
      afm: clean(body.afm),
      phone1: clean(body.phone1),
      phone2: clean(body.phone2),
      email: clean(body.email),
      source: body.source === "manual" ? "manual" : "registration",
      createdByEmail: session?.email ?? null,
    },
  });
  return NextResponse.json(row);
}
