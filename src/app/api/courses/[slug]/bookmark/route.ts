import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in to bookmark courses." }, { status: 401 });
  }

  const { slug } = await context.params;
  const db = getDb();
  const course = db.prepare("SELECT id FROM courses WHERE slug = ?").get(slug) as
    | { id: number }
    | undefined;
  if (!course) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }

  const existing = db
    .prepare("SELECT id FROM bookmarks WHERE user_id = ? AND course_id = ?")
    .get(user.id, course.id) as { id: number } | undefined;

  if (existing) {
    db.prepare("DELETE FROM bookmarks WHERE id = ?").run(existing.id);
    return NextResponse.json({ bookmarked: false });
  }

  db.prepare("INSERT INTO bookmarks (user_id, course_id) VALUES (?, ?)").run(user.id, course.id);
  return NextResponse.json({ bookmarked: true });
}
