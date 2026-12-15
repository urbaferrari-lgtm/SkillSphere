import { NextRequest, NextResponse } from "next/server";
import { getDb, slugify } from "@/db";
import { createNotification, getCurrentUser, logActivity } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const action = String(body.action ?? "");
    const db = getDb();

    if (action === "course_status") {
      const courseId = Number(body.courseId);
      const status = String(body.status);
      if (!["approved", "rejected", "pending"].includes(status)) {
        return NextResponse.json({ error: "Invalid status." }, { status: 400 });
      }
      const course = db
        .prepare("SELECT id, title, instructor_id FROM courses WHERE id = ?")
        .get(courseId) as { id: number; title: string; instructor_id: number } | undefined;
      if (!course) return NextResponse.json({ error: "Course not found." }, { status: 404 });

      db.prepare("UPDATE courses SET status = ?, updated_at = datetime('now') WHERE id = ?").run(
        status,
        courseId
      );
      createNotification(
        course.instructor_id,
        `Course ${status === "approved" ? "Approved" : "Status Updated"}`,
        `Your course "${course.title}" is now ${status}.`,
        status === "approved" ? "success" : "warning",
        "/teacher"
      );
      logActivity(user.id, "admin_course_status", `Set "${course.title}" to ${status}`);
      return NextResponse.json({ ok: true });
    }

    if (action === "toggle_featured") {
      const courseId = Number(body.courseId);
      db.prepare("UPDATE courses SET is_featured = CASE WHEN is_featured = 1 THEN 0 ELSE 1 END WHERE id = ?").run(
        courseId
      );
      return NextResponse.json({ ok: true });
    }

    if (action === "user_update") {
      const targetId = Number(body.userId);
      if (targetId === user.id && body.isActive === false) {
        return NextResponse.json({ error: "Cannot deactivate yourself." }, { status: 400 });
      }
      if (body.role && ["student", "teacher", "admin"].includes(body.role)) {
        db.prepare("UPDATE users SET role = ? WHERE id = ?").run(body.role, targetId);
      }
      if (typeof body.isActive === "boolean") {
        db.prepare("UPDATE users SET is_active = ? WHERE id = ?").run(body.isActive ? 1 : 0, targetId);
      }
      logActivity(user.id, "admin_user_update", `Updated user #${targetId}`);
      return NextResponse.json({ ok: true });
    }

    if (action === "add_category") {
      const name = String(body.name ?? "").trim();
      const description = String(body.description ?? "").trim();
      const color = String(body.color ?? "#2563EB").trim();
      if (!name) return NextResponse.json({ error: "Category name required." }, { status: 400 });
      const slug = slugify(name);
      const maxOrder = db.prepare("SELECT COALESCE(MAX(sort_order), 0) as m FROM categories").get() as {
        m: number;
      };
      db.prepare(
        "INSERT INTO categories (name, slug, description, icon, color, sort_order) VALUES (?, ?, ?, 'BookOpen', ?, ?)"
      ).run(name, slug, description, color, maxOrder.m + 1);
      logActivity(user.id, "admin_category_added", `Added category "${name}"`);
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    if (action === "delete_review") {
      db.prepare("DELETE FROM reviews WHERE id = ?").run(Number(body.reviewId));
      logActivity(user.id, "admin_review_deleted", `Deleted review #${body.reviewId}`);
      return NextResponse.json({ ok: true });
    }

    if (action === "delete_certificate") {
      db.prepare("DELETE FROM certificates WHERE id = ?").run(Number(body.certificateId));
      logActivity(user.id, "admin_certificate_revoked", `Revoked certificate #${body.certificateId}`);
      return NextResponse.json({ ok: true });
    }

    if (action === "delete_pdf") {
      db.prepare("DELETE FROM pdf_materials WHERE id = ?").run(Number(body.pdfId));
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown admin action." }, { status: 400 });
  } catch (err) {
    console.error("Admin action error:", err);
    return NextResponse.json({ error: "Failed to execute admin action." }, { status: 500 });
  }
}
