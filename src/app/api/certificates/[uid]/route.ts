import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ uid: string }> }
) {
  ensureSeeded();
  const { uid } = await context.params;
  const db = getDb();

  const cert = db
    .prepare(
      `SELECT cert.*, c.slug as course_slug, c.duration_hours, c.difficulty, cat.name as category_name
       FROM certificates cert
       JOIN courses c ON c.id = cert.course_id
       JOIN categories cat ON cat.id = c.category_id
       WHERE UPPER(cert.certificate_uid) = UPPER(?)`
    )
    .get(uid.trim());

  if (!cert) {
    return NextResponse.json({ verified: false, error: "Certificate ID not found." }, { status: 404 });
  }

  return NextResponse.json({ verified: true, certificate: cert });
}
