import crypto from "node:crypto";
import { getDb, safeJsonParse } from "@/db";
import { createNotification, logActivity } from "@/lib/auth";

export interface CourseProgressSummary {
  courseId: number;
  totalModules: number;
  completedModules: number;
  totalLessons: number;
  completedLessons: number;
  completedPdfs: number;
  remainingLessons: number;
  progressPercent: number;
  finalQuizId: number | null;
  finalQuizPassed: boolean;
  hasCertificate: boolean;
  certificateUid: string | null;
  lastLessonId: number | null;
  lastLessonTitle: string | null;
  modules: Array<{
    id: number;
    title: string;
    sortOrder: number;
    totalLessons: number;
    completedLessons: number;
    progressPercent: number;
    quizId: number | null;
    quizPassed: boolean;
  }>;
}

export function getCourseProgressForUser(userId: number, courseId: number): CourseProgressSummary {
  const db = getDb();

  const modules = db
    .prepare("SELECT id, title, sort_order FROM modules WHERE course_id = ? ORDER BY sort_order ASC, id ASC")
    .all(courseId) as Array<{ id: number; title: string; sort_order: number }>;

  const lessons = db
    .prepare("SELECT id, module_id, title FROM lessons WHERE course_id = ? ORDER BY sort_order ASC, id ASC")
    .all(courseId) as Array<{ id: number; module_id: number; title: string }>;

  const progressRows = db
    .prepare(
      "SELECT lesson_id, is_completed, completed_via FROM lesson_progress WHERE user_id = ? AND course_id = ?"
    )
    .all(userId, courseId) as Array<{ lesson_id: number; is_completed: number; completed_via: string | null }>;

  const completedMap = new Map<number, boolean>();
  let completedPdfs = 0;
  for (const r of progressRows) {
    if (r.is_completed === 1) {
      completedMap.set(r.lesson_id, true);
      if (r.completed_via === "reading") completedPdfs++;
    }
  }

  const quizzes = db
    .prepare("SELECT id, module_id, is_final_assessment FROM quizzes WHERE course_id = ?")
    .all(courseId) as Array<{ id: number; module_id: number | null; is_final_assessment: number }>;

  const passedQuizIds = new Set<number>();
  const attemptRows = db
    .prepare("SELECT DISTINCT quiz_id FROM quiz_attempts WHERE user_id = ? AND course_id = ? AND passed = 1")
    .all(userId, courseId) as Array<{ quiz_id: number }>;
  for (const a of attemptRows) passedQuizIds.add(a.quiz_id);

  let finalQuizId: number | null = null;
  const moduleQuizMap = new Map<number, number>();
  for (const q of quizzes) {
    if (q.is_final_assessment === 1) {
      finalQuizId = q.id;
    } else if (q.module_id) {
      moduleQuizMap.set(q.module_id, q.id);
    }
  }

  let completedModules = 0;
  const moduleSummaries = modules.map((m) => {
    const mLessons = lessons.filter((l) => l.module_id === m.id);
    const mCompleted = mLessons.filter((l) => completedMap.get(l.id)).length;
    const mTotal = mLessons.length;
    const pct = mTotal > 0 ? Math.round((mCompleted / mTotal) * 100) : 0;
    if (mTotal > 0 && mCompleted === mTotal) completedModules++;
    const qId = moduleQuizMap.get(m.id) ?? null;
    return {
      id: m.id,
      title: m.title,
      sortOrder: m.sort_order,
      totalLessons: mTotal,
      completedLessons: mCompleted,
      progressPercent: pct,
      quizId: qId,
      quizPassed: qId ? passedQuizIds.has(qId) : false,
    };
  });

  const totalLessons = lessons.length;
  const completedLessons = lessons.filter((l) => completedMap.get(l.id)).length;
  const remainingLessons = Math.max(0, totalLessons - completedLessons);
  const progressPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  const enrollment = db
    .prepare("SELECT last_lesson_id FROM enrollments WHERE user_id = ? AND course_id = ?")
    .get(userId, courseId) as { last_lesson_id: number | null } | undefined;

  const lastLessonId = enrollment?.last_lesson_id ?? lessons[0]?.id ?? null;
  const lastLessonTitle =
    (lastLessonId ? lessons.find((l) => l.id === lastLessonId)?.title : null) ?? null;

  const cert = db
    .prepare("SELECT certificate_uid FROM certificates WHERE user_id = ? AND course_id = ?")
    .get(userId, courseId) as { certificate_uid: string } | undefined;

  return {
    courseId,
    totalModules: modules.length,
    completedModules,
    totalLessons,
    completedLessons,
    completedPdfs,
    remainingLessons,
    progressPercent,
    finalQuizId,
    finalQuizPassed: finalQuizId ? passedQuizIds.has(finalQuizId) : true,
    hasCertificate: Boolean(cert),
    certificateUid: cert?.certificate_uid ?? null,
    lastLessonId,
    lastLessonTitle,
    modules: moduleSummaries,
  };
}

/**
 * Checks if a student has met all completion conditions (100% lessons + final assessment passed)
 * and automatically generates their verified Certificate of Completion if not yet issued.
 */
export function evaluateAndIssueCertificate(userId: number, courseId: number): string | null {
  const db = getDb();
  const existing = db
    .prepare("SELECT certificate_uid FROM certificates WHERE user_id = ? AND course_id = ?")
    .get(userId, courseId) as { certificate_uid: string } | undefined;
  if (existing) return existing.certificate_uid;

  const summary = getCourseProgressForUser(userId, courseId);
  if (summary.totalLessons === 0) return null;
  if (summary.completedLessons < summary.totalLessons) return null;
  if (summary.finalQuizId && !summary.finalQuizPassed) return null;

  const user = db.prepare("SELECT full_name FROM users WHERE id = ?").get(userId) as
    | { full_name: string }
    | undefined;
  const course = db
    .prepare(
      `SELECT c.title, u.full_name AS instructor_name
       FROM courses c
       JOIN users u ON u.id = c.instructor_id
       WHERE c.id = ?`
    )
    .get(courseId) as { title: string; instructor_name: string } | undefined;

  if (!user || !course) return null;

  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  const uid = `SS-${year}-${rand}`;

  db.prepare(
    `INSERT INTO certificates (certificate_uid, user_id, course_id, student_name, course_title, instructor_name)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(uid, userId, courseId, user.full_name, course.title, course.instructor_name);

  db.prepare(
    "UPDATE enrollments SET completed_at = COALESCE(completed_at, datetime('now')) WHERE user_id = ? AND course_id = ?"
  ).run(userId, courseId);

  createNotification(
    userId,
    "Certificate Earned!",
    `Congratulations! You completed "${course.title}" and earned Certificate ${uid}.`,
    "certificate",
    `/certificates/${uid}`
  );
  logActivity(userId, "certificate_issued", `Issued ${uid} for course ${course.title}`);

  return uid;
}

export function parseCourseRow(row: Record<string, unknown>) {
  return {
    ...row,
    objectives: safeJsonParse<string[]>(row.objectives_json as string, []),
    what_you_learn: safeJsonParse<string[]>(row.what_you_learn_json as string, []),
    skills: safeJsonParse<string[]>(row.skills_json as string, []),
    learning_outcomes: safeJsonParse<string[]>(row.learning_outcomes_json as string, []),
  };
}
