import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed";

export async function GET() {
  ensureSeeded();
  const db = getDb();

  const stats = {
    students: (db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'student'").get() as { cnt: number }).cnt,
    courses: (db.prepare("SELECT COUNT(*) as cnt FROM courses WHERE status = 'approved'").get() as { cnt: number }).cnt,
    instructors: (db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'teacher'").get() as { cnt: number }).cnt,
    certificates: (db.prepare("SELECT COUNT(*) as cnt FROM certificates").get() as { cnt: number }).cnt,
    lessons: (db.prepare("SELECT COUNT(*) as cnt FROM lessons").get() as { cnt: number }).cnt,
    enrollments: (db.prepare("SELECT COUNT(*) as cnt FROM enrollments").get() as { cnt: number }).cnt,
  };

  const featuredCourses = db
    .prepare(
      `SELECT c.id, c.title, c.slug, c.short_description, c.thumbnail_url, c.difficulty, c.duration_hours,
              cat.name as category_name, cat.slug as category_slug, cat.color as category_color,
              u.full_name as instructor_name,
              (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) as lesson_count,
              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) as enrollment_count,
              COALESCE((SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.course_id = c.id), 4.9) as avg_rating,
              (SELECT COUNT(*) FROM reviews r WHERE r.course_id = c.id) as review_count
       FROM courses c
       JOIN categories cat ON cat.id = c.category_id
       JOIN users u ON u.id = c.instructor_id
       WHERE c.status = 'approved' AND c.is_featured = 1
       ORDER BY c.id ASC
       LIMIT 6`
    )
    .all();

  const popularCategories = db
    .prepare(
      `SELECT cat.*,
              (SELECT COUNT(*) FROM courses c WHERE c.category_id = cat.id AND c.status = 'approved') as course_count
       FROM categories cat
       ORDER BY cat.sort_order ASC
       LIMIT 8`
    )
    .all();

  const testimonials = db
    .prepare(
      `SELECT r.id, r.rating, r.comment, r.created_at, u.full_name as student_name, u.headline as student_headline,
              c.title as course_title, c.slug as course_slug
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       JOIN courses c ON c.id = r.course_id
       ORDER BY r.rating DESC, r.id DESC
       LIMIT 6`
    )
    .all();

  return NextResponse.json({ stats, featuredCourses, popularCategories, testimonials });
}
