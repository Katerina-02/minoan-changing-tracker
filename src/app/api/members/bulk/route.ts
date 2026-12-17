import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const clean = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

// Appends many rows at once (Excel import). The client has already dropped
// the ones the database knows; this only validates and stores the rest.
export async function POST(request: NextRequest) {
  const session = await getSession();
  const body = await request.json();
  const rows: unknown[] = Array.isArray(body.rows) ? body.rows : [];
  if (!rows.length || rows.length > 5000) {
    return NextResponse.json({ error: "rows: 1–5000 expected" }, { status: 400 });
  }

  const data = rows
    .map((r) => r as Record<string, unknown>)
    .filter((r) => typeof r.lastName === "string" && r.lastName.trim())
    .map((r) => ({
      id: "imp" + randomUUID().replace(/-/g, "").slice(0, 16),
      supplyNumber: clean(r.supplyNumber),
      projectLabel: clean(r.projectLabel),
      lastName: String(r.lastName).trim(),
      firstName: typeof r.firstName === "string" ? r.firstName.trim() : "",
      afm: clean(r.afm),
      phone1: clean(r.phone1),
      phone2: clean(r.phone2),
      email: clean(r.email),
      source: "import",
      createdByEmail: session?.email ?? null,
    }));

  if (!data.length) return NextResponse.json({ error: "no valid rows" }, { status: 400 });
  await db.member.createMany({ data });
  const created = await db.member.findMany({ where: { id: { in: data.map((d) => d.id) } } });
  return NextResponse.json(created);
}
