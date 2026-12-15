import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { getCurrentUser, logActivity } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in to post in discussions." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const courseId = Number(body.courseId);
    const lessonId = body.lessonId ? Number(body.lessonId) : null;
    const parentId = body.parentId ? Number(body.parentId) : null;
    const content = String(body.content ?? "").trim();

    if (!courseId || content.length < 2) {
      return NextResponse.json({ error: "Comment cannot be empty." }, { status: 400 });
    }

    const db = getDb();
    const course = db.prepare("SELECT id, instructor_id FROM courses WHERE id = ?").get(courseId) as
      | { id: number; instructor_id: number }
      | undefined;
    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    const enrolled = db
      .prepare("SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?")
      .get(user.id, courseId);
    if (!enrolled && user.role !== "admin" && course.instructor_id !== user.id) {
      return NextResponse.json(
        { error: "Only enrolled students or instructors can post." },
        { status: 403 }
      );
    }

    const res = db
      .prepare(
        "INSERT INTO discussions (course_id, lesson_id, user_id, parent_id, content) VALUES (?, ?, ?, ?, ?)"
      )
      .run(courseId, lessonId, user.id, parentId, content);

    logActivity(user.id, "discussion_posted", `Posted in course #${courseId}`);

    const created = db
      .prepare(
        `SELECT d.*, u.full_name as user_name, u.role as user_role, u.avatar_url as user_avatar
         FROM discussions d
         JOIN users u ON u.id = d.user_id
         WHERE d.id = ?`
      )
      .get(Number(res.lastInsertRowid));

    return NextResponse.json({ discussion: created }, { status: 201 });
  } catch (err) {
    console.error("Discussion error:", err);
    return NextResponse.json({ error: "Failed to post comment." }, { status: 500 });
  }
}
