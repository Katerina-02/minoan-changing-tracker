import { db } from "@/lib/db";

export type FieldChange = { field: string; from: unknown; to: unknown };

// Fields whose changes are worth recording in a request's history.
const TRACKED_FIELDS = [
  "status",
  "lastName",
  "firstName",
  "afm",
  "supplyNumber",
  "contactInfo",
  "contactPersonName",
  "description",
  "projectId",
  "changeTypes",
  "changeTypeOther",
  "supplyType",
  "isUrgent",
  "isNetBilling",
  "isVulnerable",
  "isDistrictHeating",
  "isArvi",
  "completedDate",
  "deletedDate",
  "deleteReason",
  "partialNotes",
  "membershipChecklist",
] as const;

function norm(v: unknown): unknown {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (v === undefined || v === "") return null;
  return v;
}

// Compares the stored row with the values about to be written.
export function diffEntry(existing: Record<string, unknown>, data: Record<string, unknown>): FieldChange[] {
  const out: FieldChange[] = [];
  for (const field of TRACKED_FIELDS) {
    if (!(field in data)) continue;
    const from = norm(existing[field]);
    const to = norm(data[field]);
    if (JSON.stringify(from) === JSON.stringify(to)) continue;
    out.push({ field, from, to });
  }
  return out;
}

type Attachment = { url: string; name: string };

export function asAttachments(v: unknown): Attachment[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((a): a is Attachment => !!a && typeof (a as Attachment).url === "string")
    .map((a) => ({ url: a.url, name: typeof a.name === "string" && a.name ? a.name : "Αρχείο" }));
}

export async function logEvent(
  entryId: string,
  byEmail: string | null | undefined,
  action: "updated" | "status",
  changes: FieldChange[]
) {
  if (!changes.length) return;
  try {
    await db.entryEvent.create({
      data: { entryId, byEmail: byEmail ?? null, action, changes: changes as unknown as object },
    });
  } catch {
    // The audit trail must never break the actual save.
  }
}
