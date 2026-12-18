import { db } from "@/lib/db";

// Excel opens a UTF-8 CSV correctly (Greek letters included) when it starts with a BOM.
function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "﻿";
  const headers = Object.keys(rows[0]);
  const cell = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + [headers.join(","), ...rows.map((r) => headers.map((h) => cell(r[h])).join(","))].join("\r\n");
}

const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

export type BackupFile = { filename: string; content: string; rows: number };

export async function buildBackup(): Promise<BackupFile[]> {
  const [entries, members, contacts, comments] = await Promise.all([
    db.entry.findMany({ orderBy: { date: "asc" } }),
    db.member.findMany({ orderBy: { lastName: "asc" } }),
    db.contact.findMany({ orderBy: { lastName: "asc" } }),
    db.entryComment.findMany({ orderBy: { at: "asc" } }),
  ]);

  const entryRows = entries.map((e) => ({
    "Κωδικός": e.id,
    "Τύπος": e.type === "membership" ? "Νέο μέλος" : "Αλλαγή",
    "Έργο": e.projectId ?? "",
    "Ημερομηνία": day(e.date),
    "Επώνυμο": e.lastName,
    "Όνομα": e.firstName,
    "ΑΦΜ": e.afm ?? "",
    "Παροχή": e.supplyNumber ?? "",
    "Επικοινωνία": e.contactInfo ?? "",
    "Άτομο επικοινωνίας": e.contactPersonName ?? "",
    "Είδος αλλαγής": [...e.changeTypes, e.changeTypeOther ?? ""].filter(Boolean).join(" + "),
    "Περιγραφή": e.description,
    "Κατάσταση": e.status,
    "Άμεση προτεραιότητα": e.isUrgent ? "ΝΑΙ" : "",
    "Προστέθηκε σε λίστα": day(e.listedDate),
    "Στάλθηκε": day(e.completedDate),
    "Διαγράφηκε": day(e.deletedDate),
    "Αιτιολογία διαγραφής": e.deleteReason ?? "",
    "Σχόλια μερικής εκτέλεσης": Array.isArray(e.partialNotes)
      ? (e.partialNotes as { date?: string; text?: string }[]).map((n) => `${n.date ?? ""}: ${n.text ?? ""}`).join(" | ")
      : "",
    "Συνημμένα (ονόματα)": Array.isArray(e.attachments)
      ? (e.attachments as { name?: string }[]).map((a) => a.name ?? "").join(" | ")
      : "",
    "Καταχωρήθηκε από": e.createdByEmail ?? "",
    "Δημιουργήθηκε": e.createdAt.toISOString(),
  }));

  const memberRows = members.map((m) => ({
    "Επώνυμο": m.lastName,
    "Όνομα": m.firstName,
    "ΑΦΜ": m.afm ?? "",
    "Παροχή": m.supplyNumber ?? "",
    "Έργο": m.projectLabel ?? "",
    "Τηλέφωνο 1": m.phone1 ?? "",
    "Τηλέφωνο 2": m.phone2 ?? "",
    "Email": m.email ?? "",
    "Πηγή": m.source,
  }));

  const contactRows = contacts.map((c) => ({
    "Επώνυμο": c.lastName,
    "Όνομα": c.firstName,
    "ΑΦΜ": c.afm ?? "",
    "Στοιχεία επικοινωνίας": Array.isArray(c.contacts)
      ? (c.contacts as { value?: string; personName?: string }[]).map((x) => x.value + (x.personName ? ` (${x.personName})` : "")).join(" | ")
      : "",
    "Έργα": c.projectIds.join(", "),
  }));

  const commentRows = comments.map((c) => ({
    "Κωδικός αιτήματος": c.entryId,
    "Ημερομηνία": c.at.toISOString(),
    "Από": c.byEmail ?? "",
    "Σχόλιο": c.text,
  }));

  return [
    { filename: "aitimata.csv", content: toCsv(entryRows), rows: entryRows.length },
    { filename: "vasi-melon.csv", content: toCsv(memberRows), rows: memberRows.length },
    { filename: "katalogos-epikoinonias.csv", content: toCsv(contactRows), rows: contactRows.length },
    { filename: "sxolia.csv", content: toCsv(commentRows), rows: commentRows.length },
  ];
}
