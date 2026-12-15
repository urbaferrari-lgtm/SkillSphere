import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed";

export async function GET() {
  ensureSeeded();
  const db = getDb();
  const categories = db
    .prepare(
      `SELECT cat.*,
              (SELECT COUNT(*) FROM courses c WHERE c.category_id = cat.id AND c.status = 'approved') as course_count
       FROM categories cat
       ORDER BY cat.sort_order ASC`
    )
    .all();

  return NextResponse.json({ categories });
}
