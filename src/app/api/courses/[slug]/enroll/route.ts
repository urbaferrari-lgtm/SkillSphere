import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { createNotification, getCurrentUser, logActivity, touchUserStreak } from "@/lib/auth";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in to enroll in this course." }, { status: 401 });
  }

  const { slug } = await context.params;
  const db = getDb();
  const course = db
    .prepare("SELECT id, title, slug, status FROM courses WHERE slug = ?")
    .get(slug) as { id: number; title: string; slug: string; status: string } | undefined;

  if (!course || course.status !== "approved") {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }

  const firstLesson = db
    .prepare(
      `SELECT l.id FROM lessons l
       JOIN modules m ON m.id = l.module_id
       WHERE l.course_id = ?
       ORDER BY m.sort_order ASC, l.sort_order ASC, l.id ASC
       LIMIT 1`
    )
    .get(course.id) as { id: number } | undefined;

  const existing = db
    .prepare("SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?")
    .get(user.id, course.id);

  if (!existing) {
    db.prepare(
      "INSERT INTO enrollments (user_id, course_id, last_lesson_id) VALUES (?, ?, ?)"
    ).run(user.id, course.id, firstLesson?.id ?? null);

    touchUserStreak(user.id);
    createNotification(
      user.id,
      "Enrolled Successfully",
      `You are now enrolled in "${course.title}". Start your first PDF lesson anytime!`,
      "success",
      `/learn/${course.slug}`
    );
    logActivity(user.id, "course_enrolled", `Enrolled in ${course.title}`);
  }

  return NextResponse.json({ ok: true, enrolled: true, redirectUrl: `/learn/${course.slug}` });
}
