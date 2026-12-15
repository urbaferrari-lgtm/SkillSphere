import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  ensureSeeded();
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const db = getDb();

  const stats = {
    totalUsers: (db.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number }).c,
    totalStudents: (db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'student'").get() as { c: number }).c,
    totalTeachers: (db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'teacher'").get() as { c: number }).c,
    totalCourses: (db.prepare("SELECT COUNT(*) as c FROM courses").get() as { c: number }).c,
    pendingCourses: (db.prepare("SELECT COUNT(*) as c FROM courses WHERE status = 'pending'").get() as { c: number }).c,
    totalEnrollments: (db.prepare("SELECT COUNT(*) as c FROM enrollments").get() as { c: number }).c,
    totalCertificates: (db.prepare("SELECT COUNT(*) as c FROM certificates").get() as { c: number }).c,
    totalPdfs: (db.prepare("SELECT COUNT(*) as c FROM pdf_materials").get() as { c: number }).c,
  };

  const users = db
    .prepare(
      `SELECT id, username, email, full_name, role, is_active, streak_days, created_at,
              (SELECT COUNT(*) FROM enrollments e WHERE e.user_id = users.id) as enrolled_count,
              (SELECT COUNT(*) FROM courses c WHERE c.instructor_id = users.id) as courses_created
       FROM users
       ORDER BY id DESC`
    )
    .all();

  const courses = db
    .prepare(
      `SELECT c.id, c.title, c.slug, c.difficulty, c.duration_hours, c.status, c.is_featured, c.created_at,
              cat.name as category_name, u.full_name as instructor_name,
              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) as enrollment_count,
              (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) as lesson_count
       FROM courses c
       JOIN categories cat ON cat.id = c.category_id
       JOIN users u ON u.id = c.instructor_id
       ORDER BY CASE WHEN c.status = 'pending' THEN 0 ELSE 1 END, c.id DESC`
    )
    .all();

  const categories = db
    .prepare(
      `SELECT cat.*,
              (SELECT COUNT(*) FROM courses c WHERE c.category_id = cat.id) as course_count
       FROM categories cat
       ORDER BY cat.sort_order ASC`
    )
    .all();

  const materials = db
    .prepare(
      `SELECT p.id, p.title, p.file_url, p.total_pages, p.created_at,
              l.title as lesson_title, c.title as course_title, u.full_name as uploaded_by_name
       FROM pdf_materials p
       JOIN lessons l ON l.id = p.lesson_id
       JOIN courses c ON c.id = l.course_id
       LEFT JOIN users u ON u.id = p.uploaded_by
       ORDER BY p.id DESC
       LIMIT 60`
    )
    .all();

  const reviews = db
    .prepare(
      `SELECT r.*, u.full_name as student_name, c.title as course_title
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       JOIN courses c ON c.id = r.course_id
       ORDER BY r.id DESC`
    )
    .all();

  const certificates = db
    .prepare(
      `SELECT cert.*, c.slug as course_slug
       FROM certificates cert
       JOIN courses c ON c.id = cert.course_id
       ORDER BY cert.id DESC`
    )
    .all();

  const activityLogs = db
    .prepare(
      `SELECT a.*, u.full_name as user_name, u.role as user_role
       FROM activity_logs a
       LEFT JOIN users u ON u.id = a.user_id
       ORDER BY a.id DESC
       LIMIT 40`
    )
    .all();

  return NextResponse.json({
    stats,
    users,
    courses,
    categories,
    materials,
    reviews,
    certificates,
    activityLogs,
  });
}
