import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureUploadDirs } from "@/lib/pdf-generator";

const MAX_BYTES = 25 * 1024 * 1024; // 25MB

function estimatePdfPages(buffer: Buffer): number {
  try {
    const text = buffer.toString("latin1");
    const matches = text.match(/\/Type\s*\/Page\b(?!s)/g);
    if (matches && matches.length > 0) return matches.length;
  } catch {
    // ignore
  }
  return 1;
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "teacher" && user.role !== "admin")) {
    return NextResponse.json(
      { error: "Only teachers and admins can upload materials." },
      { status: 403 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const kind = String(formData.get("kind") ?? "pdf"); // "pdf" | "thumbnail"

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "File exceeds 25MB limit." }, { status: 400 });
    }

    const ext = path.extname(file.name).toLowerCase();
    const { pdfDir, thumbDir } = ensureUploadDirs();
    const uniqueId = crypto.randomBytes(5).toString("hex");
    const baseSafe = path
      .basename(file.name, ext)
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 40);

    const bytes = Buffer.from(await file.arrayBuffer());

    if (kind === "thumbnail") {
      if (![".png", ".jpg", ".jpeg", ".webp", ".svg"].includes(ext)) {
        return NextResponse.json(
          { error: "Thumbnail must be PNG, JPG, WEBP, or SVG." },
          { status: 400 }
        );
      }
      const fileName = `${baseSafe}-${uniqueId}${ext}`;
      fs.writeFileSync(path.join(thumbDir, fileName), bytes);
      return NextResponse.json({ fileUrl: `/uploads/thumbnails/${fileName}` });
    }

    if (ext !== ".pdf") {
      return NextResponse.json({ error: "Study material must be a .pdf file." }, { status: 400 });
    }

    // Verify PDF magic header
    if (bytes.subarray(0, 4).toString("ascii") !== "%PDF") {
      return NextResponse.json({ error: "Invalid PDF file signature." }, { status: 400 });
    }

    const fileName = `${baseSafe}-${uniqueId}.pdf`;
    fs.writeFileSync(path.join(pdfDir, fileName), bytes);
    const totalPages = estimatePdfPages(bytes);

    return NextResponse.json({
      fileUrl: `/uploads/pdfs/${fileName}`,
      totalPages,
      originalName: file.name,
    });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: "Failed to upload file." }, { status: 500 });
  }
}
