import { NextRequest, NextResponse } from "next/server";
import { del } from "@vercel/blob";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { asAttachments, diffEntry, logEvent } from "@/lib/history";

export const dynamic = "force-dynamic";

const PATCHABLE_FIELDS = [
  "lastName",
  "firstName",
  "afm",
  "supplyNumber",
  "contactInfo",
  "contactPersonName",
  "description",
  "status",
  "partialNotes",
  "completedDate",
  "listedDate",
  "deletedDate",
  "deleteReason",
  "attachments",
  "projectId",
  "membershipChecklist",
  "isVulnerable",
  "isDistrictHeating",
  "isArvi",
  "isUrgent",
  "isReady",
  "isNetBilling",
  "changeTypes",
  "changeTypeOther",
  "supplyType",
] as const;

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getSession();
  const body = await request.json();

  const data: Record<string, unknown> = {};
  for (const field of PATCHABLE_FIELDS) {
    if (!(field in body)) continue;
    if (field === "completedDate" || field === "deletedDate" || field === "listedDate") {
      data[field] = body[field] ? new Date(body[field]) : null;
    } else if (field === "attachments") {
      data[field] = asAttachments(body[field]);
    } else {
      data[field] = body[field];
    }
  }
  // The legacy single-file columns are superseded by "attachments".
  if ("attachments" in data) {
    data.fileUrl = null;
    data.fileName = null;
  }

  const existing = await db.entry.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Entry not found" }, { status: 404 });
  }

  const changes = diffEntry(existing as unknown as Record<string, unknown>, data);
  const oldFiles = asAttachments(existing.attachments);
  const newFiles = "attachments" in data ? (data.attachments as { url: string; name: string }[]) : oldFiles;
  const added = newFiles.filter((f) => !oldFiles.some((o) => o.url === f.url));
  const removed = oldFiles.filter((o) => !newFiles.some((f) => f.url === o.url));
  if (added.length) changes.push({ field: "attachmentsAdded", from: null, to: added.map((f) => f.name) });
  if (removed.length) changes.push({ field: "attachmentsRemoved", from: removed.map((f) => f.name), to: null });

  const row = await db.entry.update({ where: { id }, data });

  // Files that were removed or replaced must not stay in the store, unreferenced.
  for (const f of removed) await del(f.url).catch(() => {});

  await logEvent(id, session?.email, changes.some((c) => c.field === "status") ? "status" : "updated", changes);

  return NextResponse.json(row);
}

// Permanent delete is only ever offered in the UI for already
// soft-deleted entries (status "deleted") — enforce that here too,
// so a stray API call can't hard-delete an active request.
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const existing = await db.entry.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Entry not found" }, { status: 404 });
  }
  if (existing.status !== "deleted") {
    return NextResponse.json(
      { error: "Only already-deleted entries can be permanently deleted" },
      { status: 400 }
    );
  }

  await db.entry.delete({ where: { id } });
  await db.entryEvent.deleteMany({ where: { entryId: id } }).catch(() => {});
  await db.entryComment.deleteMany({ where: { entryId: id } }).catch(() => {});
  for (const f of asAttachments(existing.attachments)) {
    await del(f.url).catch(() => {});
  }
  if (existing.fileUrl) {
    await del(existing.fileUrl).catch(() => {});
  }
  return NextResponse.json({ ok: true });
}
