import { NextRequest, NextResponse } from "next/server";
import { get } from "@vercel/blob";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { asAttachments } from "@/lib/history";

export const dynamic = "force-dynamic";

// Streams one attachment of a request (?i=N, default the first) back to an
// authenticated viewer. The Blob store is private, so nobody can fetch the
// stored url directly — this is the only path through which a file leaves it.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const entry = await db.entry.findUnique({ where: { id } });
  if (!entry) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const files = asAttachments(entry.attachments);
  const index = Number(request.nextUrl.searchParams.get("i") ?? "0");
  const file = files[Number.isInteger(index) ? index : 0];
  if (!file) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const result = await get(file.url, { access: "private" });
  if (!result || result.statusCode !== 200) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return new NextResponse(result.stream, {
    headers: {
      "Content-Type": result.blob.contentType,
      "Content-Disposition": `inline; filename="${encodeURIComponent(file.name)}"`,
      "Cache-Control": "private, max-age=0, no-store",
    },
  });
}
