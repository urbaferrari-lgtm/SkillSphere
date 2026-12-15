import { NextRequest, NextResponse } from "next/server";
import { getDb, safeJsonParse } from "@/db";
import { getCurrentUser, logActivity, touchUserStreak } from "@/lib/auth";
import { evaluateAndIssueCertificate, getCourseProgressForUser } from "@/lib/course-helpers";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const lessonId = Number(body.lessonId);
    const action = String(body.action ?? "heartbeat") as "open" | "heartbeat" | "manual";
    const pageNumber = Number(body.pageNumber ?? 1);
    const deltaSeconds = Math.min(Math.max(Number(body.deltaSeconds ?? 0), 0), 15);

    if (!lessonId) {
      return NextResponse.json({ error: "Lesson ID is required." }, { status: 400 });
    }

    const db = getDb();
    const lesson = db
      .prepare("SELECT id, course_id, title FROM lessons WHERE id = ?")
      .get(lessonId) as { id: number; course_id: number; title: string } | undefined;
    if (!lesson) {
      return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    }

    // Update last studied lesson if enrolled
    db.prepare(
      "UPDATE enrollments SET last_lesson_id = ? WHERE user_id = ? AND course_id = ?"
    ).run(lesson.id, user.id, lesson.course_id);

    const pdf = db
      .prepare(
        "SELECT total_pages, required_pages, min_read_seconds FROM pdf_materials WHERE lesson_id = ? ORDER BY id ASC LIMIT 1"
      )
      .get(lesson.id) as
      | { total_pages: number; required_pages: number; min_read_seconds: number }
      | undefined;

    const existing = db
      .prepare("SELECT * FROM lesson_progress WHERE user_id = ? AND lesson_id = ?")
      .get(user.id, lesson.id) as
      | {
          id: number;
          pages_viewed_json: string;
          max_page_reached: number;
          active_read_seconds: number;
          pdf_opened_at: string | null;
          is_completed: number;
          completed_via: string | null;
        }
      | undefined;

    const pagesSet = new Set<number>(
      existing ? safeJsonParse<number[]>(existing.pages_viewed_json, []) : []
    );

    if (action === "open" || action === "heartbeat") {
      if (Number.isInteger(pageNumber) && pageNumber >= 1) {
        pagesSet.add(pageNumber);
      }
    }

    const pagesViewed = Array.from(pagesSet).sort((a, b) => a - b);
    const maxPageReached = Math.max(existing?.max_page_reached ?? 0, ...pagesViewed, 0);
    const activeReadSeconds =
      (existing?.active_read_seconds ?? 0) + (action === "heartbeat" ? deltaSeconds : 0);

    let isCompleted = existing?.is_completed === 1;
    let completedVia = existing?.completed_via ?? null;
    let autoCompletedNow = false;

    if (action === "manual") {
      isCompleted = true;
      if (!completedVia) completedVia = "manual";
    } else if (!isCompleted && action === "heartbeat") {
      const requiredPages = pdf?.required_pages ?? 1;
      const minSeconds = pdf?.min_read_seconds ?? 10;
      const totalPages = pdf?.total_pages ?? 1;
      // Meaningful reading check: must have viewed required pages AND reached final page AND spent minimum active reading seconds
      if (
        pagesViewed.length >= requiredPages &&
        maxPageReached >= totalPages &&
        activeReadSeconds >= minSeconds
      ) {
        isCompleted = true;
        completedVia = "reading";
        autoCompletedNow = true;
      }
    }

    if (!existing) {
      db.prepare(
        `INSERT INTO lesson_progress (
          user_id, lesson_id, course_id, pages_viewed_json, max_page_reached,
          active_read_seconds, pdf_opened_at, is_completed, completed_via, completed_at
        ) VALUES (?, ?, ?, ?, ?, ?, datetime('now'), ?, ?, ?)`
      ).run(
        user.id,
        lesson.id,
        lesson.course_id,
        JSON.stringify(pagesViewed),
        maxPageReached,
        activeReadSeconds,
        isCompleted ? 1 : 0,
        completedVia,
        isCompleted ? new Date().toISOString() : null
      );
      if (action === "open") {
        logActivity(user.id, "pdf_opened", `Opened PDF for "${lesson.title}"`);
      }
    } else {
      db.prepare(
        `UPDATE lesson_progress SET
          pages_viewed_json = ?,
          max_page_reached = ?,
          active_read_seconds = ?,
          pdf_opened_at = COALESCE(pdf_opened_at, datetime('now')),
          is_completed = ?,
          completed_via = ?,
          completed_at = CASE WHEN ? = 1 AND completed_at IS NULL THEN datetime('now') ELSE completed_at END,
          updated_at = datetime('now')
         WHERE id = ?`
      ).run(
        JSON.stringify(pagesViewed),
        maxPageReached,
        activeReadSeconds,
        isCompleted ? 1 : 0,
        completedVia,
        isCompleted ? 1 : 0,
        existing.id
      );
    }

    if (autoCompletedNow || action === "manual") {
      touchUserStreak(user.id);
      logActivity(
        user.id,
        "lesson_completed",
        `Completed "${lesson.title}" via ${completedVia}`
      );
    }

    const certificateUid = isCompleted
      ? evaluateAndIssueCertificate(user.id, lesson.course_id)
      : null;

    const summary = getCourseProgressForUser(user.id, lesson.course_id);

    return NextResponse.json({
      lessonProgress: {
        lessonId: lesson.id,
        pagesViewed,
        maxPageReached,
        activeReadSeconds,
        isCompleted,
        completedVia,
        autoCompletedNow,
      },
      summary,
      certificateUid,
    });
  } catch (err) {
    console.error("Reading progress error:", err);
    return NextResponse.json({ error: "Failed to record reading progress." }, { status: 500 });
  }
}
