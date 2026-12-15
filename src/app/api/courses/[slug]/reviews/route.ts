import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { getCurrentUser, logActivity } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in to submit a review." }, { status: 401 });
  }

  const { slug } = await context.params;
  const db = getDb();
  const course = db.prepare("SELECT id, title FROM courses WHERE slug = ?").get(slug) as
    | { id: number; title: string }
    | undefined;
  if (!course) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }

  // Only enrolled students can review courses
  const enrolled = db
    .prepare("SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?")
    .get(user.id, course.id);
  if (!enrolled) {
    return NextResponse.json(
      { error: "Only enrolled students can review this course." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const rating = Number(body.rating);
  const comment = String(body.comment ?? "").trim();

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "Rating must be between 1 and 5." }, { status: 400 });
  }
  if (comment.length < 5) {
    return NextResponse.json(
      { error: "Please write at least 5 characters of feedback." },
      { status: 400 }
    );
  }

  db.prepare(
    `INSERT INTO reviews (user_id, course_id, rating, comment)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, course_id) DO UPDATE SET
       rating = excluded.rating,
       comment = excluded.comment,
       updated_at = datetime('now')`
  ).run(user.id, course.id, rating, comment);

  logActivity(user.id, "review_submitted", `Reviewed ${course.title} (${rating}/5)`);

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { slug } = await context.params;
  const db = getDb();
  const course = db.prepare("SELECT id FROM courses WHERE slug = ?").get(slug) as
    | { id: number }
    | undefined;
  if (!course) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }

  db.prepare("DELETE FROM reviews WHERE user_id = ? AND course_id = ?").run(user.id, course.id);
  return NextResponse.json({ ok: true });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "teacher" && user.role !== "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { slug } = await context.params;
  const db = getDb();
  const course = db
    .prepare("SELECT id, instructor_id FROM courses WHERE slug = ?")
    .get(slug) as { id: number; instructor_id: number } | undefined;

  if (!course) {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }
  if (user.role !== "admin" && course.instructor_id !== user.id) {
    return NextResponse.json({ error: "You can only reply on your own courses." }, { status: 403 });
  }

  const body = await req.json();
  const reviewId = Number(body.reviewId);
  const reply = String(body.reply ?? "").trim();

  if (!reviewId || !reply) {
    return NextResponse.json({ error: "Review ID and reply are required." }, { status: 400 });
  }

  db.prepare(
    "UPDATE reviews SET teacher_reply = ?, teacher_replied_at = datetime('now') WHERE id = ? AND course_id = ?"
  ).run(reply, reviewId, course.id);

  return NextResponse.json({ ok: true });
}
