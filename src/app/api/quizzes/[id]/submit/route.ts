import { NextRequest, NextResponse } from "next/server";
import { getDb, safeJsonParse } from "@/db";
import { createNotification, getCurrentUser, logActivity, touchUserStreak } from "@/lib/auth";
import { evaluateAndIssueCertificate, getCourseProgressForUser } from "@/lib/course-helpers";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const quizId = Number(id);
    const body = await req.json();
    const answers = (body.answers ?? {}) as Record<string, number>;
    const durationSeconds = Math.max(0, Number(body.durationSeconds ?? 0));

    const db = getDb();
    const quiz = db
      .prepare(
        `SELECT q.*, c.title as course_title, c.slug as course_slug
         FROM quizzes q
         JOIN courses c ON c.id = q.course_id
         WHERE q.id = ?`
      )
      .get(quizId) as
      | {
          id: number;
          course_id: number;
          title: string;
          is_final_assessment: number;
          passing_score: number;
          course_title: string;
          course_slug: string;
        }
      | undefined;

    if (!quiz) {
      return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
    }

    const questions = db
      .prepare(
        "SELECT id, question, options_json, correct_index, explanation FROM quiz_questions WHERE quiz_id = ? ORDER BY sort_order ASC, id ASC"
      )
      .all(quizId) as Array<{
      id: number;
      question: string;
      options_json: string;
      correct_index: number;
      explanation: string;
    }>;

    if (questions.length === 0) {
      return NextResponse.json({ error: "This quiz has no questions yet." }, { status: 400 });
    }

    let correctCount = 0;
    const orderedAnswers: number[] = [];
    const results = questions.map((q) => {
      const selectedIndex =
        answers[String(q.id)] !== undefined ? Number(answers[String(q.id)]) : -1;
      orderedAnswers.push(selectedIndex);
      const isCorrect = selectedIndex === q.correct_index;
      if (isCorrect) correctCount++;
      return {
        questionId: q.id,
        question: q.question,
        options: safeJsonParse<string[]>(q.options_json, []),
        selectedIndex,
        correctIndex: q.correct_index,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const totalCount = questions.length;
    const scorePercent = Math.round((correctCount / totalCount) * 100);
    const passed = scorePercent >= quiz.passing_score;

    db.prepare(
      `INSERT INTO quiz_attempts (user_id, quiz_id, course_id, answers_json, score_percent, correct_count, total_count, passed, duration_seconds)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      user.id,
      quizId,
      quiz.course_id,
      JSON.stringify(orderedAnswers),
      scorePercent,
      correctCount,
      totalCount,
      passed ? 1 : 0,
      durationSeconds
    );

    touchUserStreak(user.id);
    logActivity(
      user.id,
      "quiz_submitted",
      `Scored ${scorePercent}% (${passed ? "Passed" : "Failed"}) on ${quiz.title}`
    );

    if (passed) {
      createNotification(
        user.id,
        `Quiz Passed (${scorePercent}%)`,
        `Great job passing "${quiz.title}" in ${quiz.course_title}!`,
        "success",
        `/learn/${quiz.course_slug}`
      );
    }

    const certificateUid = passed
      ? evaluateAndIssueCertificate(user.id, quiz.course_id)
      : null;

    const summary = getCourseProgressForUser(user.id, quiz.course_id);

    return NextResponse.json({
      attempt: {
        totalCount,
        correctCount,
        incorrectCount: totalCount - correctCount,
        scorePercent,
        passingScore: quiz.passing_score,
        passed,
        durationSeconds,
      },
      results,
      certificateUid,
      summary,
    });
  } catch (err) {
    console.error("Quiz submit error:", err);
    return NextResponse.json({ error: "Failed to submit quiz." }, { status: 500 });
  }
}
