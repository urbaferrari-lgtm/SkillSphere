import { NextRequest, NextResponse } from "next/server";
import { getDb, slugify } from "@/db";
import { ensureSeeded } from "@/db/seed";
import { createNotification, getCurrentUser, logActivity } from "@/lib/auth";
import { generateCourseThumbnailSvg } from "@/lib/pdf-generator";

export async function GET() {
  ensureSeeded();
  const user = await getCurrentUser();
  if (!user || (user.role !== "teacher" && user.role !== "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  const whereClause = user.role === "admin" ? "" : "WHERE c.instructor_id = ?";
  const params = user.role === "admin" ? [] : [user.id];

  const courses = db
    .prepare(
      `SELECT c.*, cat.name as category_name, cat.color as category_color,
              u.full_name as instructor_name,
              (SELECT COUNT(*) FROM modules m WHERE m.course_id = c.id) as module_count,
              (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) as lesson_count,
              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) as enrollment_count,
              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.completed_at IS NOT NULL) as completion_count,
              COALESCE((SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.course_id = c.id), 0) as avg_rating,
              (SELECT COUNT(*) FROM reviews r WHERE r.course_id = c.id) as review_count
       FROM courses c
       JOIN categories cat ON cat.id = c.category_id
       JOIN users u ON u.id = c.instructor_id
       ${whereClause}
       ORDER BY c.id DESC`
    )
    .all(...params);

  const reviews = db
    .prepare(
      `SELECT r.*, u.full_name as student_name, c.title as course_title, c.slug as course_slug
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       JOIN courses c ON c.id = r.course_id
       ${user.role === "admin" ? "" : "WHERE c.instructor_id = ?"}
       ORDER BY r.created_at DESC`
    )
    .all(...params);

  const quizStats = db
    .prepare(
      `SELECT q.id, q.title, c.title as course_title, q.passing_score,
              COUNT(qa.id) as attempt_count,
              COALESCE(ROUND(AVG(qa.score_percent), 1), 0) as avg_score,
              COALESCE(SUM(qa.passed), 0) as pass_count
       FROM quizzes q
       JOIN courses c ON c.id = q.course_id
       LEFT JOIN quiz_attempts qa ON qa.quiz_id = q.id
       ${user.role === "admin" ? "" : "WHERE c.instructor_id = ?"}
       GROUP BY q.id
       ORDER BY attempt_count DESC`
    )
    .all(...params);

  return NextResponse.json({ courses, reviews, quizStats });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "teacher" && user.role !== "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const title = String(body.title ?? "").trim();
    const shortDescription = String(body.shortDescription ?? "").trim();
    const overview = String(body.overview ?? shortDescription).trim();
    const categoryId = Number(body.categoryId);
    const difficulty = ["Beginner", "Intermediate", "Advanced"].includes(body.difficulty)
      ? body.difficulty
      : "Beginner";
    const durationHours = Math.max(1, Number(body.durationHours ?? 10));
    const skills = Array.isArray(body.skills) ? body.skills : ["Core Foundations"];
    const objectives = Array.isArray(body.objectives)
      ? body.objectives
      : [`Master the essential principles of ${title}.`];
    const whatYouLearn = Array.isArray(body.whatYouLearn)
      ? body.whatYouLearn
      : [`Practical workflows and structured study materials for ${title}.`];
    const outcomes = Array.isArray(body.learningOutcomes)
      ? body.learningOutcomes
      : ["Complete modules, pass quizzes, and earn a verified certificate."];

    if (!title || !shortDescription || !categoryId) {
      return NextResponse.json(
        { error: "Title, short description, and category are required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const cat = db.prepare("SELECT id, name, color FROM categories WHERE id = ?").get(categoryId) as
      | { id: number; name: string; color: string }
      | undefined;
    if (!cat) {
      return NextResponse.json({ error: "Invalid category." }, { status: 400 });
    }

    let slug = slugify(title);
    const slugExists = db.prepare("SELECT id FROM courses WHERE slug = ?").get(slug);
    if (slugExists) slug = `${slug}-${Date.now().toString().slice(-4)}`;

    const thumbnailUrl =
      String(body.thumbnailUrl ?? "").trim() ||
      generateCourseThumbnailSvg(`course-${slug}.svg`, title, cat.name, cat.color);

    // Admin-created courses are approved immediately; teacher courses enter approval queue (or approved if admin)
    const status = user.role === "admin" ? "approved" : "pending";

    const res = db
      .prepare(
        `INSERT INTO courses (
          title, slug, short_description, overview, objectives_json, what_you_learn_json,
          skills_json, learning_outcomes_json, thumbnail_url, category_id, instructor_id,
          difficulty, duration_hours, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        title,
        slug,
        shortDescription,
        overview,
        JSON.stringify(objectives),
        JSON.stringify(whatYouLearn),
        JSON.stringify(skills),
        JSON.stringify(outcomes),
        thumbnailUrl,
        categoryId,
        user.id,
        difficulty,
        durationHours,
        status
      );

    const courseId = Number(res.lastInsertRowid);

    // Notify admins if pending
    if (status === "pending") {
      const admins = db.prepare("SELECT id FROM users WHERE role = 'admin'").all() as Array<{
        id: number;
      }>;
      for (const a of admins) {
        createNotification(
          a.id,
          "Course Pending Approval",
          `"${title}" submitted by ${user.full_name} is ready for review.`,
          "warning",
          "/admin"
        );
      }
    }

    logActivity(user.id, "course_created", `Created course "${title}" (${status})`);

    const created = db.prepare("SELECT * FROM courses WHERE id = ?").get(courseId);
    return NextResponse.json({ course: created }, { status: 201 });
  } catch (err) {
    console.error("Create course error:", err);
    return NextResponse.json({ error: "Failed to create course." }, { status: 500 });
  }
}
