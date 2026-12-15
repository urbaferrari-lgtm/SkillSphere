import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  ensureSeeded();
  const db = getDb();
  const user = await getCurrentUser();
  const { searchParams } = req.nextUrl;

  const q = (searchParams.get("q") ?? "").trim().toLowerCase();
  const category = (searchParams.get("category") ?? "").trim();
  const difficulty = (searchParams.get("difficulty") ?? "").trim();
  const sort = (searchParams.get("sort") ?? "featured").trim();

  const conditions: string[] = ["c.status = 'approved'"];
  const params: (string | number)[] = [];

  if (q) {
    conditions.push(
      "(LOWER(c.title) LIKE ? OR LOWER(c.short_description) LIKE ? OR LOWER(cat.name) LIKE ? OR LOWER(u.full_name) LIKE ?)"
    );
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }

  if (category && category !== "all") {
    conditions.push("(cat.slug = ? OR cat.name = ?)");
    params.push(category, category);
  }

  if (difficulty && difficulty !== "all") {
    conditions.push("c.difficulty = ?");
    params.push(difficulty);
  }

  let orderBy = "c.is_featured DESC, c.id ASC";
  if (sort === "rating") orderBy = "avg_rating DESC, enrollment_count DESC";
  else if (sort === "popular") orderBy = "enrollment_count DESC, c.id ASC";
  else if (sort === "newest") orderBy = "c.id DESC";

  const courses = db
    .prepare(
      `SELECT c.id, c.title, c.slug, c.short_description, c.thumbnail_url, c.difficulty, c.duration_hours, c.is_featured,
              cat.id as category_id, cat.name as category_name, cat.slug as category_slug, cat.color as category_color,
              u.id as instructor_id, u.full_name as instructor_name, u.headline as instructor_headline,
              (SELECT COUNT(*) FROM modules m WHERE m.course_id = c.id) as module_count,
              (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) as lesson_count,
              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) as enrollment_count,
              COALESCE((SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.course_id = c.id), 4.9) as avg_rating,
              (SELECT COUNT(*) FROM reviews r WHERE r.course_id = c.id) as review_count
       FROM courses c
       JOIN categories cat ON cat.id = c.category_id
       JOIN users u ON u.id = c.instructor_id
       WHERE ${conditions.join(" AND ")}
       ORDER BY ${orderBy}`
    )
    .all(...params) as Array<Record<string, unknown>>;

  let enrolledSet = new Set<number>();
  let bookmarkSet = new Set<number>();
  if (user) {
    const enr = db.prepare("SELECT course_id FROM enrollments WHERE user_id = ?").all(user.id) as Array<{
      course_id: number;
    }>;
    enrolledSet = new Set(enr.map((e) => e.course_id));
    const bms = db.prepare("SELECT course_id FROM bookmarks WHERE user_id = ?").all(user.id) as Array<{
      course_id: number;
    }>;
    bookmarkSet = new Set(bms.map((b) => b.course_id));
  }

  const enriched = courses.map((c) => ({
    ...c,
    is_enrolled: enrolledSet.has(Number(c.id)),
    is_bookmarked: bookmarkSet.has(Number(c.id)),
  }));

  return NextResponse.json({ courses: enriched });
}
