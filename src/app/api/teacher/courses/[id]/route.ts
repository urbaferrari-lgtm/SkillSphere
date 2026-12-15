import { NextRequest, NextResponse } from "next/server";
import { getDb, safeJsonParse } from "@/db";
import { getCurrentUser, logActivity } from "@/lib/auth";
import { getCourseProgressForUser, parseCourseRow } from "@/lib/course-helpers";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "teacher" && user.role !== "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const courseId = Number(id);
  const db = getDb();

  const course = db.prepare("SELECT * FROM courses WHERE id = ?").get(courseId) as
    | Record<string, unknown>
    | undefined;
  if (!course) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }
  if (user.role !== "admin" && Number(course.instructor_id) !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const modules = db
    .prepare("SELECT * FROM modules WHERE course_id = ? ORDER BY sort_order ASC, id ASC")
    .all(courseId) as Array<Record<string, unknown>>;

  const lessons = db
    .prepare("SELECT * FROM lessons WHERE course_id = ? ORDER BY sort_order ASC, id ASC")
    .all(courseId) as Array<Record<string, unknown>>;

  const pdfs = db
    .prepare(
      `SELECT p.* FROM pdf_materials p
       JOIN lessons l ON l.id = p.lesson_id
       WHERE l.course_id = ?`
    )
    .all(courseId) as Array<Record<string, unknown>>;

  const articles = db
    .prepare(
      `SELECT a.* FROM articles a
       JOIN lessons l ON l.id = a.lesson_id
       WHERE l.course_id = ?`
    )
    .all(courseId) as Array<Record<string, unknown>>;

  const quizzes = db
    .prepare("SELECT * FROM quizzes WHERE course_id = ? ORDER BY is_final_assessment ASC, id ASC")
    .all(courseId) as Array<Record<string, unknown>>;

  const questions = db
    .prepare(
      `SELECT qq.* FROM quiz_questions qq
       JOIN quizzes q ON q.id = qq.quiz_id
       WHERE q.course_id = ?
       ORDER BY qq.sort_order ASC, qq.id ASC`
    )
    .all(courseId) as Array<Record<string, unknown>>;

  const enrolledRows = db
    .prepare(
      `SELECT e.enrolled_at, e.completed_at, u.id as user_id, u.full_name, u.email, u.username
       FROM enrollments e
       JOIN users u ON u.id = e.user_id
       WHERE e.course_id = ?
       ORDER BY e.enrolled_at DESC`
    )
    .all(courseId) as Array<{
    enrolled_at: string;
    completed_at: string | null;
    user_id: number;
    full_name: string;
    email: string;
    username: string;
  }>;

  const students = enrolledRows.map((s) => {
    const progress = getCourseProgressForUser(s.user_id, courseId);
    const quizAttempts = db
      .prepare(
        "SELECT COUNT(*) as attempts, COALESCE(ROUND(AVG(score_percent), 1), 0) as avg_score FROM quiz_attempts WHERE user_id = ? AND course_id = ?"
      )
      .get(s.user_id, courseId) as { attempts: number; avg_score: number };
    return {
      ...s,
      progressPercent: progress.progressPercent,
      completedLessons: progress.completedLessons,
      totalLessons: progress.totalLessons,
      quizAttempts: quizAttempts.attempts,
      avgQuizScore: quizAttempts.avg_score,
    };
  });

  const curriculum = modules.map((m) => ({
    ...m,
    lessons: lessons
      .filter((l) => l.module_id === m.id)
      .map((l) => ({
        ...l,
        learningObjectives: safeJsonParse<string[]>(l.learning_objectives_json as string, []),
        pdfs: pdfs.filter((p) => p.lesson_id === l.id),
        articles: articles.filter((a) => a.lesson_id === l.id),
      })),
    quizzes: quizzes
      .filter((q) => q.module_id === m.id && q.is_final_assessment === 0)
      .map((q) => ({
        ...q,
        questions: questions
          .filter((qq) => qq.quiz_id === q.id)
          .map((qq) => ({
            ...qq,
            options: safeJsonParse<string[]>(qq.options_json as string, []),
          })),
      })),
  }));

  const finalQuizzes = quizzes
    .filter((q) => q.is_final_assessment === 1)
    .map((q) => ({
      ...q,
      questions: questions
        .filter((qq) => qq.quiz_id === q.id)
        .map((qq) => ({
          ...qq,
          options: safeJsonParse<string[]>(qq.options_json as string, []),
        })),
    }));

  return NextResponse.json({
    course: parseCourseRow(course),
    curriculum,
    finalQuizzes,
    students,
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "teacher" && user.role !== "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const courseId = Number(id);
  const db = getDb();

  const course = db.prepare("SELECT * FROM courses WHERE id = ?").get(courseId) as
    | { id: number; instructor_id: number; title: string }
    | undefined;
  if (!course) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }
  if (user.role !== "admin" && course.instructor_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const title = String(body.title ?? course.title).trim();
  const shortDescription = String(body.shortDescription ?? "").trim();
  const overview = String(body.overview ?? "").trim();
  const difficulty = body.difficulty;
  const durationHours = body.durationHours ? Number(body.durationHours) : undefined;
  const categoryId = body.categoryId ? Number(body.categoryId) : undefined;
  const thumbnailUrl = body.thumbnailUrl ? String(body.thumbnailUrl).trim() : undefined;

  db.prepare(
    `UPDATE courses SET
      title = COALESCE(NULLIF(?, ''), title),
      short_description = COALESCE(NULLIF(?, ''), short_description),
      overview = COALESCE(NULLIF(?, ''), overview),
      difficulty = COALESCE(?, difficulty),
      duration_hours = COALESCE(?, duration_hours),
      category_id = COALESCE(?, category_id),
      thumbnail_url = COALESCE(?, thumbnail_url),
      updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    title,
    shortDescription,
    overview,
    ["Beginner", "Intermediate", "Advanced"].includes(difficulty) ? difficulty : null,
    durationHours ?? null,
    categoryId ?? null,
    thumbnailUrl ?? null,
    courseId
  );

  logActivity(user.id, "course_updated", `Updated course #${courseId}`);
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "teacher" && user.role !== "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const courseId = Number(id);
  const db = getDb();

  const course = db.prepare("SELECT id, instructor_id, title FROM courses WHERE id = ?").get(courseId) as
    | { id: number; instructor_id: number; title: string }
    | undefined;
  if (!course) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }
  if (user.role !== "admin" && course.instructor_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  db.prepare("DELETE FROM courses WHERE id = ?").run(courseId);
  logActivity(user.id, "course_deleted", `Deleted course "${course.title}"`);
  return NextResponse.json({ ok: true });
}
