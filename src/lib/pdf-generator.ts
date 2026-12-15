import fs from "node:fs";
import path from "node:path";
import { jsPDF } from "jspdf";

export interface PdfSectionContent {
  heading: string;
  body: string;
  keyPoints?: string[];
  codeSnippet?: string;
}

export interface GenerateLessonPdfInput {
  fileName: string;
  courseTitle: string;
  moduleTitle: string;
  lessonTitle: string;
  instructorName: string;
  objectives: string[];
  notes: string;
  sections: PdfSectionContent[];
}

export function ensureUploadDirs() {
  const pdfDir = path.join(process.cwd(), "public", "uploads", "pdfs");
  const thumbDir = path.join(process.cwd(), "public", "uploads", "thumbnails");
  fs.mkdirSync(pdfDir, { recursive: true });
  fs.mkdirSync(thumbDir, { recursive: true });
  return { pdfDir, thumbDir };
}

/**
 * Generates a real, multi-page educational PDF document on disk using jsPDF
 * and returns its public URL path and exact page count.
 */
export function generateLessonPdf(input: GenerateLessonPdfInput): {
  fileUrl: string;
  totalPages: number;
} {
  const { pdfDir } = ensureUploadDirs();
  const safeName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const outPath = path.join(pdfDir, safeName);

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const contentWidth = pageWidth - margin * 2;

  const drawHeaderFooter = (pageNum: number, isCover = false) => {
    if (!isCover) {
      doc.setFillColor(248, 250, 252);
      doc.rect(0, 0, pageWidth, 42, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(37, 99, 235);
      doc.text("SKILLSPHERE", margin, 26);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 116, 139);
      doc.text(`${input.courseTitle}  •  ${input.lessonTitle}`, margin + 78, 26, {
        maxWidth: contentWidth - 80,
      });
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, 42, pageWidth - margin, 42);
    }

    // Footer
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 40, pageWidth - margin, pageHeight - 40);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text("SkillSphere — 100% Free Online Learning Platform", margin, pageHeight - 23);
    doc.text(`Page ${pageNum}`, pageWidth - margin - 35, pageHeight - 23);
  };

  // --- PAGE 1: Cover + Objectives + Quick Summary ---
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, pageWidth, 165, "F");
  doc.setFillColor(124, 58, 237);
  doc.rect(pageWidth - 160, 0, 160, 165, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(219, 234, 254);
  doc.text("SKILLSPHERE OFFICIAL STUDY GUIDE", margin, 48);

  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  const titleLines = doc.splitTextToSize(input.lessonTitle, contentWidth);
  doc.text(titleLines, margin, 82);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(224, 231, 255);
  doc.text(`${input.courseTitle}  |  ${input.moduleTitle}`, margin, 134, {
    maxWidth: contentWidth,
  });
  doc.setFontSize(9.5);
  doc.text(`Instructor: ${input.instructorName}  •  100% Free Open Learning Resource`, margin, 152);

  let y = 205;

  // Learning Objectives Box
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(191, 219, 254);
  const objHeight = 46 + input.objectives.length * 20;
  doc.roundedRect(margin, y, contentWidth, objHeight, 8, 8, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(30, 64, 175);
  doc.text("Learning Objectives", margin + 16, y + 24);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  let objY = y + 44;
  for (const obj of input.objectives) {
    const wrapped = doc.splitTextToSize(`•  ${obj}`, contentWidth - 36);
    doc.text(wrapped, margin + 18, objY);
    objY += wrapped.length * 14 + 4;
  }

  y += objHeight + 24;

  // Important Notes Box
  doc.setFillColor(245, 243, 255);
  doc.setDrawColor(221, 214, 254);
  const noteLines = doc.splitTextToSize(input.notes, contentWidth - 32);
  const noteBoxH = 44 + noteLines.length * 14;
  doc.roundedRect(margin, y, contentWidth, noteBoxH, 8, 8, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(109, 40, 217);
  doc.text("Important Study Notes", margin + 16, y + 24);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(30, 41, 59);
  doc.text(noteLines, margin + 16, y + 44);

  y += noteBoxH + 26;

  // Section 0 preview on Page 1 if space permits
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text("Reading Guide Overview", margin, y);
  y += 18;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(51, 65, 85);
  const overviewText =
    "Read through every page of this study guide carefully. SkillSphere tracks your active page reading across the document and automatically marks the topic complete once you complete the reading material.";
  doc.text(doc.splitTextToSize(overviewText, contentWidth), margin, y);

  drawHeaderFooter(1, true);

  // --- SUBSEQUENT PAGES: Detailed Study Sections (1 section per page for clear multi-page reading) ---
  let pageCount = 1;
  for (let i = 0; i < input.sections.length; i++) {
    const sec = input.sections[i];
    doc.addPage();
    pageCount++;
    drawHeaderFooter(pageCount, false);

    let sy = 76;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(37, 99, 235);
    doc.text(`${i + 1}. ${sec.heading}`, margin, sy);
    sy += 24;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    const bodyLines = doc.splitTextToSize(sec.body, contentWidth);
    doc.text(bodyLines, margin, sy);
    sy += bodyLines.length * 16 + 18;

    if (sec.keyPoints && sec.keyPoints.length > 0) {
      doc.setFillColor(240, 253, 244);
      doc.setDrawColor(187, 247, 208);
      const kpHeight = 38 + sec.keyPoints.length * 20;
      doc.roundedRect(margin, sy, contentWidth, kpHeight, 6, 6, "FD");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(22, 163, 74);
      doc.text("Key Takeaways & Exam Tips", margin + 14, sy + 20);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(20, 83, 45);
      let ky = sy + 38;
      for (const kp of sec.keyPoints) {
        const kpLines = doc.splitTextToSize(`✓  ${kp}`, contentWidth - 32);
        doc.text(kpLines, margin + 14, ky);
        ky += kpLines.length * 14 + 4;
      }
      sy += kpHeight + 20;
    }

    if (sec.codeSnippet) {
      doc.setFillColor(15, 23, 42);
      const codeLines = doc.splitTextToSize(sec.codeSnippet, contentWidth - 28);
      const codeH = 28 + codeLines.length * 13;
      doc.roundedRect(margin, sy, contentWidth, codeH, 6, 6, "F");
      doc.setFont("courier", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(226, 232, 240);
      doc.text(codeLines, margin + 14, sy + 20);
      sy += codeH + 20;
    }

    // Practice Check box at bottom of page
    const practiceY = Math.max(sy + 10, pageHeight - 135);
    if (practiceY < pageHeight - 75) {
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(margin, practiceY, contentWidth, 58, 6, 6, "FD");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(37, 99, 235);
      doc.text("Self-Check Reflection", margin + 14, practiceY + 20);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      doc.text(
        `Summarize "${sec.heading}" in your own words before moving to the next page or module quiz.`,
        margin + 14,
        practiceY + 38,
        { maxWidth: contentWidth - 28 }
      );
    }
  }

  const arrayBuffer = doc.output("arraybuffer");
  fs.writeFileSync(outPath, Buffer.from(arrayBuffer));

  return {
    fileUrl: `/uploads/pdfs/${safeName}`,
    totalPages: pageCount,
  };
}

/**
 * Generates clean custom SVG course thumbnails locally so every course has an attractive, crisp visual.
 */
export function generateCourseThumbnailSvg(
  fileName: string,
  title: string,
  categoryName: string,
  accentHex: string
): string {
  const { thumbDir } = ensureUploadDirs();
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const outPath = path.join(thumbDir, safeName);

  const escapeXml = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const shortTitle = title.length > 36 ? title.slice(0, 34) + "…" : title;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${accentHex}" />
      <stop offset="100%" stop-color="#0F172A" />
    </linearGradient>
    <linearGradient id="glow" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.18" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.02" />
    </linearGradient>
  </defs>
  <rect width="800" height="450" fill="url(#bg)" />
  <circle cx="680" cy="95" r="140" fill="url(#glow)" />
  <circle cx="110" cy="390" r="110" fill="url(#glow)" />
  <rect x="44" y="42" width="160" height="34" rx="17" fill="rgba(255,255,255,0.16)" />
  <text x="64" y="64" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700" fill="#FFFFFF">100% FREE COURSE</text>
  <text x="46" y="135" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="600" fill="rgba(255,255,255,0.86)">${escapeXml(categoryName)}</text>
  <text x="46" y="205" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="800" fill="#FFFFFF">${escapeXml(shortTitle)}</text>
  <rect x="46" y="250" width="90" height="6" rx="3" fill="#FFFFFF" opacity="0.7" />
  <rect x="46" y="348" width="230" height="48" rx="12" fill="rgba(15,23,42,0.45)" stroke="rgba(255,255,255,0.22)" />
  <text x="68" y="378" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700" fill="#FFFFFF">SkillSphere Academy</text>
</svg>`;

  fs.writeFileSync(outPath, svg, "utf8");
  return `/uploads/thumbnails/${safeName}`;
}
