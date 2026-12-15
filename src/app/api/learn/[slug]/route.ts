import { NextRequest, NextResponse } from "next/server";
import { getDb, safeJsonParse } from "@/db";
import { ensureSeeded } from "@/db/seed";
import { getCurrentUser } from "@/lib/auth";
import { getCourseProgressForUser } from "@/lib/course-helpers";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  ensureSeeded();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in to access the learning portal." }, { status: 401 });
  }

  const { slug } = await context.params;
  const db = getDb();
  const course = db
    .prepare(
      `SELECT c.id, c.title, c.slug, c.short_description, c.difficulty, c.duration_hours, c.instructor_id,
              cat.name as category_name, u.full_name as instructor_name
       FROM courses c
       JOIN categories cat ON cat.id = c.category_id
       JOIN users u ON u.id = c.instructor_id
       WHERE c.slug = ?`
    )
    .get(slug) as
    | {
        id: number;
        title: string;
        slug: string;
        short_description: string;
        difficulty: string;
        duration_hours: number;
        instructor_id: number;
        category_name: string;
        instructor_name: string;
      }
    | undefined;

  if (!course) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }

  const enrolled = db
    .prepare("SELECT id, last_lesson_id FROM enrollments WHERE user_id = ? AND course_id = ?")
    .get(user.id, course.id) as { id: number; last_lesson_id: number | null } | undefined;

  const isStaff = user.role === "admin" || course.instructor_id === user.id;
  if (!enrolled && !isStaff) {
    return NextResponse.json(
      { error: "You must enroll in this course to unlock the learning portal." },
      { status: 403 }
    );
  }

  const modules = db
    .prepare("SELECT * FROM modules WHERE course_id = ? ORDER BY sort_order ASC, id ASC")
    .all(course.id) as Array<{ id: number; title: string; description: string; sort_order: number }>;

  const lessons = db
    .prepare("SELECT * FROM lessons WHERE course_id = ? ORDER BY sort_order ASC, id ASC")
    .all(course.id) as Array<{
    id: number;
    module_id: number;
    course_id: number;
    title: string;
    learning_objectives_json: string;
    important_notes: string;
    sort_order: number;
    estimated_minutes: number;
  }>;

  const pdfs = db
    .prepare(
      `SELECT p.* FROM pdf_materials p
       JOIN lessons l ON l.id = p.lesson_id
       WHERE l.course_id = ?
       ORDER BY p.id ASC`
    )
    .all(course.id) as Array<{
    id: number;
    lesson_id: number;
    title: string;
    file_url: string;
    total_pages: number;
    required_pages: number;
    min_read_seconds: number;
  }>;

  const articles = db
    .prepare(
      `SELECT a.* FROM articles a
       JOIN lessons l ON l.id = a.lesson_id
       WHERE l.course_id = ?
       ORDER BY a.id ASC`
    )
    .all(course.id) as Array<{
    id: number;
    lesson_id: number;
    title: string;
    summary: string;
    content: string;
    external_url: string;
    source_name: string;
    read_minutes: number;
  }>;

  const progressRows = db
    .prepare("SELECT * FROM lesson_progress WHERE user_id = ? AND course_id = ?")
    .all(user.id, course.id) as Array<{
    lesson_id: number;
    pages_viewed_json: string;
    max_page_reached: number;
    active_read_seconds: number;
    pdf_opened_at: string | null;
    is_completed: number;
    completed_via: string | null;
    completed_at: string | null;
  }>;

  const progressMap = new Map<number, (typeof progressRows)[number]>();
  for (const p of progressRows) progressMap.set(p.lesson_id, p);

  const quizzes = db
    .prepare(
      `SELECT q.*, (SELECT COUNT(*) FROM quiz_questions qq WHERE qq.quiz_id = q.id) as question_count
       FROM quizzes q WHERE q.course_id = ?`
    )
    .all(course.id) as Array<{
    id: number;
    module_id: number | null;
    course_id: number;
    title: string;
    is_final_assessment: number;
    passing_score: number;
    time_limit_minutes: number;
    question_count: number;
  }>;

  const bestAttempts = db
    .prepare(
      `SELECT quiz_id, MAX(score_percent) as best_score, MAX(passed) as passed
       FROM quiz_attempts
       WHERE user_id = ? AND course_id = ?
       GROUP BY quiz_id`
    )
    .all(user.id, course.id) as Array<{ quiz_id: number; best_score: number; passed: number }>;
  const attemptMap = new Map<number, { best_score: number; passed: boolean }>();
  for (const a of bestAttempts) {
    attemptMap.set(a.quiz_id, { best_score: a.best_score, passed: a.passed === 1 });
  }

  const structuredModules = modules.map((mod) => {
    const modLessons = lessons
      .filter((l) => l.module_id === mod.id)
      .map((l) => {
        const lp = progressMap.get(l.id);
        return {
          id: l.id,
          moduleId: l.module_id,
          title: l.title,
          sortOrder: l.sort_order,
          estimatedMinutes: l.estimated_minutes,
          learningObjectives: safeJsonParse<string[]>(l.learning_objectives_json, []),
          importantNotes: l.important_notes,
          pdfs: pdfs.filter((p) => p.lesson_id === l.id),
          articles: articles.filter((a) => a.lesson_id === l.id),
          progress: {
            pagesViewed: lp ? safeJsonParse<number[]>(lp.pages_viewed_json, []) : [],
            maxPageReached: lp?.max_page_reached ?? 0,
            activeReadSeconds: lp?.active_read_seconds ?? 0,
            pdfOpenedAt: lp?.pdf_opened_at ?? null,
            isCompleted: lp?.is_completed === 1,
            completedVia: lp?.completed_via ?? null,
            completedAt: lp?.completed_at ?? null,
          },
        };
      });

    const modQuiz = quizzes.find((q) => q.module_id === mod.id && q.is_final_assessment === 0) ?? null;
    const modQuizStats = modQuiz ? attemptMap.get(modQuiz.id) : undefined;

    return {
      ...mod,
      lessons: modLessons,
      quiz: modQuiz
        ? {
            ...modQuiz,
            bestScore: modQuizStats?.best_score ?? null,
            passed: modQuizStats?.passed ?? false,
          }
        : null,
    };
  });

  const finalQuiz = quizzes.find((q) => q.is_final_assessment === 1) ?? null;
  const finalStats = finalQuiz ? attemptMap.get(finalQuiz.id) : undefined;

  const discussions = db
    .prepare(
      `SELECT d.*, u.full_name as user_name, u.role as user_role, u.avatar_url as user_avatar
       FROM discussions d
       JOIN users u ON u.id = d.user_id
       WHERE d.course_id = ?
       ORDER BY d.created_at DESC, d.id DESC
       LIMIT 100`
    )
    .all(course.id);

  const summary = getCourseProgressForUser(user.id, course.id);

  return NextResponse.json({
    course,
    modules: structuredModules,
    finalAssessment: finalQuiz
      ? {
          ...finalQuiz,
          bestScore: finalStats?.best_score ?? null,
          passed: finalStats?.passed ?? false,
        }
      : null,
    summary,
    discussions,
    lastLessonId: enrolled?.last_lesson_id ?? lessons[0]?.id ?? null,
  });
}
