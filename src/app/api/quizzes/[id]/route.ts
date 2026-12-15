import { NextRequest, NextResponse } from "next/server";
import { getDb, safeJsonParse } from "@/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const quizId = Number(id);
  const db = getDb();

  const quiz = db
    .prepare(
      `SELECT q.*, c.title as course_title, c.slug as course_slug, c.instructor_id
       FROM quizzes q
       JOIN courses c ON c.id = q.course_id
       WHERE q.id = ?`
    )
    .get(quizId) as
    | {
        id: number;
        module_id: number | null;
        course_id: number;
        title: string;
        is_final_assessment: number;
        passing_score: number;
        time_limit_minutes: number;
        course_title: string;
        course_slug: string;
        instructor_id: number;
      }
    | undefined;

  if (!quiz) {
    return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  }

  const enrolled = db
    .prepare("SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?")
    .get(user.id, quiz.course_id);
  if (!enrolled && user.role !== "admin" && quiz.instructor_id !== user.id) {
    return NextResponse.json({ error: "Enroll in the course to take this quiz." }, { status: 403 });
  }

  const questions = db
    .prepare(
      "SELECT id, question, options_json, sort_order FROM quiz_questions WHERE quiz_id = ? ORDER BY sort_order ASC, id ASC"
    )
    .all(quizId) as Array<{
    id: number;
    question: string;
    options_json: string;
    sort_order: number;
  }>;

  const pastAttempts = db
    .prepare(
      "SELECT id, score_percent, correct_count, total_count, passed, duration_seconds, attempted_at FROM quiz_attempts WHERE user_id = ? AND quiz_id = ? ORDER BY id DESC LIMIT 10"
    )
    .all(user.id, quizId);

  return NextResponse.json({
    quiz,
    questions: questions.map((q) => ({
      id: q.id,
      question: q.question,
      options: safeJsonParse<string[]>(q.options_json, []),
      sortOrder: q.sort_order,
    })),
    pastAttempts,
  });
}
