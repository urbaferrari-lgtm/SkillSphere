import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed";
import { getCurrentUser } from "@/lib/auth";
import { getCourseProgressForUser } from "@/lib/course-helpers";

export async function GET() {
  ensureSeeded();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();

  const enrolledRows = db
    .prepare(
      `SELECT e.enrolled_at, e.completed_at, e.last_lesson_id,
              c.id, c.title, c.slug, c.short_description, c.thumbnail_url, c.difficulty, c.duration_hours,
              cat.name as category_name, cat.color as category_color,
              u.full_name as instructor_name
       FROM enrollments e
       JOIN courses c ON c.id = e.course_id
       JOIN categories cat ON cat.id = c.category_id
       JOIN users u ON u.id = c.instructor_id
       WHERE e.user_id = ?
       ORDER BY e.enrolled_at DESC`
    )
    .all(user.id) as Array<Record<string, unknown>>;

  const enrolledCourses = enrolledRows.map((row) => {
    const progress = getCourseProgressForUser(user.id, Number(row.id));
    return {
      ...row,
      id: Number(row.id),
      completed_at: row.completed_at as string | null,
      progress,
    };
  });

  const totalEnrolled = enrolledCourses.length;
  const completedCourses = enrolledCourses.filter(
    (c) =>
      c.progress.progressPercent === 100 ||
      c.completed_at !== null
  ).length;
  const inProgressCourses = totalEnrolled - completedCourses;
  const overallProgress =
    totalEnrolled > 0
      ? Math.round(
          enrolledCourses.reduce((acc, c) => acc + c.progress.progressPercent, 0) / totalEnrolled
        )
      : 0;

  const certificates = db
    .prepare(
      `SELECT cert.*, c.slug as course_slug, cat.name as category_name
       FROM certificates cert
       JOIN courses c ON c.id = cert.course_id
       JOIN categories cat ON cat.id = c.category_id
       WHERE cert.user_id = ?
       ORDER BY cert.issued_at DESC`
    )
    .all(user.id);

  const quizAttempts = db
    .prepare(
      `SELECT qa.*, q.title as quiz_title, q.is_final_assessment, q.passing_score,
              c.title as course_title, c.slug as course_slug
       FROM quiz_attempts qa
       JOIN quizzes q ON q.id = qa.quiz_id
       JOIN courses c ON c.id = qa.course_id
       WHERE qa.user_id = ?
       ORDER BY qa.attempted_at DESC, qa.id DESC
       LIMIT 20`
    )
    .all(user.id);

  const recentActivity = db
    .prepare(
      "SELECT id, action, details, created_at FROM activity_logs WHERE user_id = ? ORDER BY id DESC LIMIT 12"
    )
    .all(user.id);

  const bookmarks = db
    .prepare(
      `SELECT c.id, c.title, c.slug, c.thumbnail_url, c.difficulty, c.duration_hours,
              cat.name as category_name, u.full_name as instructor_name
       FROM bookmarks b
       JOIN courses c ON c.id = b.course_id
       JOIN categories cat ON cat.id = c.category_id
       JOIN users u ON u.id = c.instructor_id
       WHERE b.user_id = ?
       ORDER BY b.created_at DESC`
    )
    .all(user.id);

  const recentlyViewed = db
    .prepare(
      `SELECT c.id, c.title, c.slug, c.thumbnail_url, c.difficulty, c.duration_hours,
              cat.name as category_name, rv.viewed_at
       FROM recently_viewed rv
       JOIN courses c ON c.id = rv.course_id
       JOIN categories cat ON cat.id = c.category_id
       WHERE rv.user_id = ?
       ORDER BY rv.viewed_at DESC
       LIMIT 4`
    )
    .all(user.id);

  const enrolledIds = enrolledCourses.map((c) => Number(c.id));
  const placeholders = enrolledIds.length > 0 ? enrolledIds.map(() => "?").join(",") : "-1";
  const recommendedCourses = db
    .prepare(
      `SELECT c.id, c.title, c.slug, c.short_description, c.thumbnail_url, c.difficulty, c.duration_hours,
              cat.name as category_name, u.full_name as instructor_name,
              (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) as lesson_count,
              COALESCE((SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.course_id = c.id), 4.9) as avg_rating
       FROM courses c
       JOIN categories cat ON cat.id = c.category_id
       JOIN users u ON u.id = c.instructor_id
       WHERE c.status = 'approved' AND c.id NOT IN (${placeholders})
       ORDER BY c.is_featured DESC, c.id ASC
       LIMIT 4`
    )
    .all(...enrolledIds);

  const streakLogs = db
    .prepare(
      "SELECT activity_date, actions_count FROM streak_days_log WHERE user_id = ? ORDER BY activity_date DESC LIMIT 30"
    )
    .all(user.id);

  const notifications = db
    .prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 15")
    .all(user.id);

  return NextResponse.json({
    stats: {
      totalEnrolled,
      inProgressCourses,
      completedCourses,
      overallProgress,
      certificatesCount: certificates.length,
      streakDays: user.streak_days,
    },
    enrolledCourses,
    certificates,
    quizAttempts,
    recentActivity,
    bookmarks,
    recentlyViewed,
    recommendedCourses,
    streakLogs,
    notifications,
  });
}
