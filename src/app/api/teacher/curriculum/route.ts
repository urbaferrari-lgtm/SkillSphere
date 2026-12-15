import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { generateLessonPdf } from "@/lib/pdf-generator";

function verifyCourseAccess(courseId: number, userId: number, role: string): boolean {
  if (role === "admin") return true;
  const db = getDb();
  const c = db.prepare("SELECT instructor_id FROM courses WHERE id = ?").get(courseId) as
    | { instructor_id: number }
    | undefined;
  return Boolean(c && c.instructor_id === userId);
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "teacher" && user.role !== "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const action = String(body.action ?? "");
    const courseId = Number(body.courseId);

    if (!courseId || !verifyCourseAccess(courseId, user.id, user.role)) {
      return NextResponse.json({ error: "Course access denied." }, { status: 403 });
    }

    const db = getDb();

    if (action === "add_module") {
      const title = String(body.title ?? "").trim();
      const description = String(body.description ?? "").trim();
      if (!title) return NextResponse.json({ error: "Module title required." }, { status: 400 });
      const maxOrder = db
        .prepare("SELECT COALESCE(MAX(sort_order), 0) as m FROM modules WHERE course_id = ?")
        .get(courseId) as { m: number };
      const res = db
        .prepare(
          "INSERT INTO modules (course_id, title, description, sort_order) VALUES (?, ?, ?, ?)"
        )
        .run(courseId, title, description, maxOrder.m + 1);
      return NextResponse.json({ id: Number(res.lastInsertRowid) }, { status: 201 });
    }

    if (action === "add_lesson") {
      const moduleId = Number(body.moduleId);
      const title = String(body.title ?? "").trim();
      const notes = String(body.importantNotes ?? "Review all pages and key concepts.").trim();
      const objectives = Array.isArray(body.objectives)
        ? body.objectives
        : [`Understand core concepts of ${title}`];
      const estimatedMinutes = Math.max(5, Number(body.estimatedMinutes ?? 15));

      if (!moduleId || !title) {
        return NextResponse.json({ error: "Module ID and lesson title required." }, { status: 400 });
      }
      const maxOrder = db
        .prepare("SELECT COALESCE(MAX(sort_order), 0) as m FROM lessons WHERE module_id = ?")
        .get(moduleId) as { m: number };

      const res = db
        .prepare(
          `INSERT INTO lessons (module_id, course_id, title, learning_objectives_json, important_notes, sort_order, estimated_minutes)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          moduleId,
          courseId,
          title,
          JSON.stringify(objectives),
          notes,
          maxOrder.m + 1,
          estimatedMinutes
        );
      const lessonId = Number(res.lastInsertRowid);

      // If PDF URL was uploaded, attach it; otherwise auto-generate a real starter PDF
      if (body.pdfUrl) {
        db.prepare(
          `INSERT INTO pdf_materials (lesson_id, title, file_url, total_pages, required_pages, min_read_seconds, uploaded_by)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).run(
          lessonId,
          String(body.pdfTitle ?? `${title} Study Guide`),
          String(body.pdfUrl),
          Math.max(1, Number(body.totalPages ?? 1)),
          Math.max(1, Number(body.requiredPages ?? body.totalPages ?? 1)),
          Math.max(5, Number(body.minReadSeconds ?? 10)),
          user.id
        );
      } else {
        const courseRow = db.prepare("SELECT title FROM courses WHERE id = ?").get(courseId) as {
          title: string;
        };
        const modRow = db.prepare("SELECT title FROM modules WHERE id = ?").get(moduleId) as {
          title: string;
        };
        const generated = generateLessonPdf({
          fileName: `custom-c${courseId}-l${lessonId}.pdf`,
          courseTitle: courseRow.title,
          moduleTitle: modRow.title,
          lessonTitle: title,
          instructorName: user.full_name,
          objectives,
          notes,
          sections: [
            {
              heading: `Overview of ${title}`,
              body: notes,
              keyPoints: objectives,
            },
            {
              heading: "Summary & Review",
              body: `Complete this reading guide and verify your understanding before proceeding to the module assessment.`,
            },
          ],
        });
        db.prepare(
          `INSERT INTO pdf_materials (lesson_id, title, file_url, total_pages, required_pages, min_read_seconds, uploaded_by)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).run(
          lessonId,
          `${title} — Study Guide`,
          generated.fileUrl,
          generated.totalPages,
          generated.totalPages,
          10,
          user.id
        );
      }

      return NextResponse.json({ id: lessonId }, { status: 201 });
    }

    if (action === "add_pdf") {
      const lessonId = Number(body.lessonId);
      const title = String(body.title ?? "Study Material PDF").trim();
      const fileUrl = String(body.fileUrl ?? "").trim();
      const totalPages = Math.max(1, Number(body.totalPages ?? 1));
      if (!lessonId || !fileUrl) {
        return NextResponse.json({ error: "Lesson ID and PDF URL required." }, { status: 400 });
      }
      const res = db
        .prepare(
          `INSERT INTO pdf_materials (lesson_id, title, file_url, total_pages, required_pages, min_read_seconds, uploaded_by)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          lessonId,
          title,
          fileUrl,
          totalPages,
          Math.max(1, Number(body.requiredPages ?? totalPages)),
          Math.max(5, Number(body.minReadSeconds ?? 10)),
          user.id
        );
      return NextResponse.json({ id: Number(res.lastInsertRowid) }, { status: 201 });
    }

    if (action === "add_article") {
      const lessonId = Number(body.lessonId);
      const title = String(body.title ?? "").trim();
      const summary = String(body.summary ?? "").trim();
      const content = String(body.content ?? summary).trim();
      const externalUrl = String(body.externalUrl ?? "").trim();
      const sourceName = String(body.sourceName ?? "Instructor Reading").trim();
      if (!lessonId || !title) {
        return NextResponse.json({ error: "Lesson ID and article title required." }, { status: 400 });
      }
      const res = db
        .prepare(
          `INSERT INTO articles (lesson_id, title, summary, content, external_url, source_name, read_minutes)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(lessonId, title, summary, content, externalUrl, sourceName, Number(body.readMinutes ?? 5));
      return NextResponse.json({ id: Number(res.lastInsertRowid) }, { status: 201 });
    }

    if (action === "upsert_quiz") {
      const moduleId = body.moduleId ? Number(body.moduleId) : null;
      const isFinal = body.isFinalAssessment ? 1 : 0;
      const title = String(body.title ?? (isFinal ? "Final Course Assessment" : "Module Quiz")).trim();
      const passingScore = Math.min(100, Math.max(10, Number(body.passingScore ?? 70)));
      const timeLimitMinutes = Math.max(2, Number(body.timeLimitMinutes ?? 15));

      const existing = isFinal
        ? (db
            .prepare("SELECT id FROM quizzes WHERE course_id = ? AND is_final_assessment = 1")
            .get(courseId) as { id: number } | undefined)
        : (db
            .prepare("SELECT id FROM quizzes WHERE course_id = ? AND module_id = ? AND is_final_assessment = 0")
            .get(courseId, moduleId) as { id: number } | undefined);

      if (existing) {
        db.prepare(
          "UPDATE quizzes SET title = ?, passing_score = ?, time_limit_minutes = ? WHERE id = ?"
        ).run(title, passingScore, timeLimitMinutes, existing.id);
        return NextResponse.json({ id: existing.id });
      }

      const res = db
        .prepare(
          "INSERT INTO quizzes (module_id, course_id, title, is_final_assessment, passing_score, time_limit_minutes) VALUES (?, ?, ?, ?, ?, ?)"
        )
        .run(moduleId, courseId, title, isFinal, passingScore, timeLimitMinutes);
      return NextResponse.json({ id: Number(res.lastInsertRowid) }, { status: 201 });
    }

    if (action === "add_question") {
      const quizId = Number(body.quizId);
      const question = String(body.question ?? "").trim();
      const options = Array.isArray(body.options) ? body.options.map(String) : [];
      const correctIndex = Number(body.correctIndex ?? 0);
      const explanation = String(body.explanation ?? "").trim();

      if (!quizId || !question || options.length !== 4 || correctIndex < 0 || correctIndex > 3) {
        return NextResponse.json(
          { error: "Quiz ID, question, 4 options, and valid correct index (0-3) required." },
          { status: 400 }
        );
      }

      const maxOrder = db
        .prepare("SELECT COALESCE(MAX(sort_order), 0) as m FROM quiz_questions WHERE quiz_id = ?")
        .get(quizId) as { m: number };

      const res = db
        .prepare(
          "INSERT INTO quiz_questions (quiz_id, question, options_json, correct_index, explanation, sort_order) VALUES (?, ?, ?, ?, ?, ?)"
        )
        .run(quizId, question, JSON.stringify(options), correctIndex, explanation, maxOrder.m + 1);
      return NextResponse.json({ id: Number(res.lastInsertRowid) }, { status: 201 });
    }

    if (action === "delete_item") {
      const itemType = String(body.itemType ?? "");
      const itemId = Number(body.itemId);
      const tableMap: Record<string, string> = {
        module: "modules",
        lesson: "lessons",
        pdf: "pdf_materials",
        article: "articles",
        question: "quiz_questions",
      };
      const table = tableMap[itemType];
      if (!table || !itemId) {
        return NextResponse.json({ error: "Invalid delete target." }, { status: 400 });
      }
      db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(itemId);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown curriculum action." }, { status: 400 });
  } catch (err) {
    console.error("Curriculum error:", err);
    return NextResponse.json({ error: "Failed to update curriculum." }, { status: 500 });
  }
}
