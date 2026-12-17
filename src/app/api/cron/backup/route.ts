import { NextRequest, NextResponse } from "next/server";
import { buildBackup } from "@/lib/backup";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Monthly backup: Vercel Cron calls this with "Authorization: Bearer <CRON_SECRET>"
// (see vercel.json). It e-mails the data as CSV attachments through Resend.
// The route is exempt from the login gate in src/proxy.ts, so it checks the secret itself.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const files = await buildBackup();
  const summary = files.map((f) => ({ file: f.filename, rows: f.rows }));

  // ?dry=1 → only report what would be sent (used for testing).
  if (request.nextUrl.searchParams.get("dry") === "1") {
    return NextResponse.json({ dryRun: true, files: summary });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.BACKUP_TO;
  if (!apiKey || !to) {
    return NextResponse.json({ error: "RESEND_API_KEY and BACKUP_TO must be set" }, { status: 503 });
  }

  const today = new Date().toISOString().slice(0, 10);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.BACKUP_FROM || "Minoa Backup <onboarding@resend.dev>",
      to: [to],
      subject: `Μηνιαίο αντίγραφο ασφαλείας ΜΙΝΩΑ — ${today}`,
      text:
        `Συνημμένα το μηνιαίο αντίγραφο ασφαλείας (${today}):\n\n` +
        summary.map((s) => `• ${s.file}: ${s.rows} γραμμές`).join("\n") +
        `\n\nΤα αρχεία ανοίγουν με Excel. Τα συνημμένα έγγραφα των αιτημάτων (λογαριασμοί κ.λπ.) δεν περιλαμβάνονται — αναφέρονται μόνο τα ονόματά τους.`,
      attachments: files.map((f) => ({ filename: f.filename, content: Buffer.from(f.content, "utf8").toString("base64") })),
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    return NextResponse.json({ error: "Email provider rejected the request", status: res.status, detail: detail.slice(0, 300) }, { status: 502 });
  }
  return NextResponse.json({ ok: true, sentTo: to, files: summary });
}
