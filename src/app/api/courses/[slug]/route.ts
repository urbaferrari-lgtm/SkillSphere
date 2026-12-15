import { NextRequest, NextResponse } from "next/server";
import { getDb, safeJsonParse } from "@/db";
import { ensureSeeded } from "@/db/seed";
import { getCurrentUser } from "@/lib/auth";
import { getCourseProgressForUser, parseCourseRow } from "@/lib/course-helpers";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  ensureSeeded();
  const { slug } = await context.params;
  const db = getDb();
  const user = await getCurrentUser();

  const courseRow = db
    .prepare(
      `SELECT c.*,
              cat.name as category_name, cat.slug as category_slug, cat.color as category_color,
              u.full_name as instructor_name, u.bio as instructor_bio, u.headline as instructor_headline, u.avatar_url as instructor_avatar,
              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) as enrollment_count,
              COALESCE((SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.course_id = c.id), 4.9) as avg_rating,
              (SELECT COUNT(*) FROM reviews r WHERE r.course_id = c.id) as review_count
       FROM courses c
       JOIN categories cat ON cat.id = c.category_id
       JOIN users u ON u.id = c.instructor_id
       WHERE c.slug = ?`
    )
    .get(slug) as Record<string, unknown> | undefined;

  if (!courseRow) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }

  // Only allow viewing unapproved courses if owner or admin
  if (
    courseRow.status !== "approved" &&
    (!user || (user.role !== "admin" && user.id !== Number(courseRow.instructor_id)))
  ) {
    return NextResponse.json({ error: "Course not available." }, { status: 404 });
  }

  const courseId = Number(courseRow.id);

  // Record recently viewed
  if (user) {
    db.prepare(
      `INSERT INTO recently_viewed (user_id, course_id, viewed_at)
       VALUES (?, ?, datetime('now'))
       ON CONFLICT(user_id, course_id) DO UPDATE SET viewed_at = datetime('now')`
    ).run(user.id, courseId);
  }

  const modules = db
    .prepare("SELECT * FROM modules WHERE course_id = ? ORDER BY sort_order ASC, id ASC")
    .all(courseId) as Array<Record<string, unknown>>;

  const lessons = db
    .prepare(
      `SELECT l.id, l.module_id, l.title, l.sort_order, l.estimated_minutes,
              (SELECT COUNT(*) FROM pdf_materials p WHERE p.lesson_id = l.id) as pdf_count,
              (SELECT COUNT(*) FROM articles a WHERE a.lesson_id = l.id) as article_count
       FROM lessons l
       WHERE l.course_id = ?
       ORDER BY l.sort_order ASC, l.id ASC`
    )
    .all(courseId) as Array<Record<string, unknown>>;

  const quizzes = db
    .prepare(
      `SELECT q.id, q.module_id, q.title, q.is_final_assessment, q.passing_score, q.time_limit_minutes,
              (SELECT COUNT(*) FROM quiz_questions qq WHERE qq.quiz_id = q.id) as question_count
       FROM quizzes q
       WHERE q.course_id = ?`
    )
    .all(courseId) as Array<Record<string, unknown>>;

  const curriculum = modules.map((m) => ({
    ...m,
    lessons: lessons.filter((l) => l.module_id === m.id),
    quiz: quizzes.find((q) => q.module_id === m.id && q.is_final_assessment === 0) ?? null,
  }));

  const finalAssessment = quizzes.find((q) => q.is_final_assessment === 1) ?? null;

  const reviews = db
    .prepare(
      `SELECT r.*, u.full_name as user_name, u.username as user_username, u.avatar_url as user_avatar, u.headline as user_headline
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       WHERE r.course_id = ?
       ORDER BY r.created_at DESC, r.id DESC`
    )
    .all(courseId);

  let isEnrolled = false;
  let isBookmarked = false;
  let progress = null;
  let myReview = null;

  if (user) {
    const enr = db
      .prepare("SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?")
      .get(user.id, courseId);
    isEnrolled = Boolean(enr);

    const bm = db
      .prepare("SELECT id FROM bookmarks WHERE user_id = ? AND course_id = ?")
      .get(user.id, courseId);
    isBookmarked = Boolean(bm);

    if (isEnrolled) {
      progress = getCourseProgressForUser(user.id, courseId);
    }

    myReview =
      db
        .prepare("SELECT * FROM reviews WHERE user_id = ? AND course_id = ?")
        .get(user.id, courseId) ?? null;
  }

  return NextResponse.json({
    course: {
      ...parseCourseRow(courseRow),
      total_modules: modules.length,
      total_lessons: lessons.length,
    },
    curriculum,
    finalAssessment,
    reviews,
    isEnrolled,
    isBookmarked,
    progress,
    myReview,
    skills: safeJsonParse<string[]>(courseRow.skills_json as string, []),
  });
}
