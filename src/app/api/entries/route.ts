import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { asAttachments } from "@/lib/history";

// Multiple people poll these endpoints for live changes — never let the
// platform or a browser cache a stale response.
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const projectId = request.nextUrl.searchParams.get("projectId");
  const type = request.nextUrl.searchParams.get("type");

  if (type === "membership") {
    const rows = await db.entry.findMany({
      where: { type: "membership" },
      orderBy: { date: "asc" },
    });
    return NextResponse.json(rows, { headers: { "Cache-Control": "no-store" } });
  }

  if (!projectId) {
    return NextResponse.json({ error: "projectId is required" }, { status: 400 });
  }
  const rows = await db.entry.findMany({
    where: { projectId, type: "change" },
    orderBy: { date: "asc" },
  });
  return NextResponse.json(rows, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  const body = await request.json();
  const type = body.type === "membership" ? "membership" : "change";

  // Only id/date are truly required at the API level. The UI prompts the
  // user to confirm before submitting with a missing name/supply
  // number/description, so those are allowed through here as empty values.
  const required = ["id", "date"];
  for (const field of required) {
    if (!body[field]) {
      return NextResponse.json({ error: `${field} is required` }, { status: 400 });
    }
  }
  if (type === "change" && !body.projectId) {
    return NextResponse.json({ error: "projectId is required" }, { status: 400 });
  }

  const row = await db.entry.create({
    data: {
      id: body.id,
      type,
      projectId: type === "membership" ? null : body.projectId,
      date: new Date(body.date),
      lastName: body.lastName || "",
      firstName: body.firstName || "",
      afm: body.afm || null,
      supplyNumber: body.supplyNumber || null,
      contactInfo: body.contactInfo || null,
      contactPersonName: body.contactPersonName || null,
      description: body.description || "",
      status: "pending",
      partialNotes: [],
      attachments: asAttachments(body.attachments),
      isVulnerable: type === "membership" ? !!body.isVulnerable : false,
      isDistrictHeating: type === "membership" ? !!body.isDistrictHeating : false,
      isUrgent: !!body.isUrgent,
      isNetBilling: type === "membership" ? !!body.isNetBilling : false,
      isArvi: type === "membership" ? !!body.isArvi : false,
      changeTypes: type === "change" && Array.isArray(body.changeTypes) ? body.changeTypes : [],
      changeTypeOther: type === "change" ? body.changeTypeOther || null : null,
      supplyType: type === "membership" ? body.supplyType || null : null,
      createdByEmail: session?.email ?? null,
    },
  });
  return NextResponse.json(row);
}
