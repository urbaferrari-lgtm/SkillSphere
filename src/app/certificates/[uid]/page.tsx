"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { jsPDF } from "jspdf";
import {
  Award,
  CheckCircle2,
  Download,
  GraduationCap,
  Share2,
  ShieldCheck,
} from "lucide-react";

interface CertificateData {
  certificate_uid: string;
  student_name: string;
  course_title: string;
  course_slug: string;
  instructor_name: string;
  category_name: string;
  difficulty: string;
  duration_hours: number;
  issued_at: string;
}

export default function CertificatePage() {
  const { uid } = useParams<{ uid: string }>();
  const [cert, setCert] = useState<CertificateData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch(`/api/certificates/${uid}`, { cache: "no-store" })
      .then(async (r) => {
        if (r.ok) {
          const d = await r.json();
          setCert(d.certificate);
        }
      })
      .finally(() => setLoading(false));
  }, [uid]);

  const downloadPdf = () => {
    if (!cert) return;
    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();

    // Outer border
    doc.setFillColor(248, 250, 252);
    doc.rect(0, 0, w, h, "F");
    doc.setDrawColor(37, 99, 235);
    doc.setLineWidth(8);
    doc.rect(24, 24, w - 48, h - 48);
    doc.setDrawColor(124, 58, 237);
    doc.setLineWidth(2);
    doc.rect(36, 36, w - 72, h - 72);

    // Header bar
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(37, 99, 235);
    doc.text("SKILLSPHERE ACADEMY", w / 2, 92, { align: "center" });

    doc.setFontSize(11);
    doc.setTextColor(124, 58, 237);
    doc.text("LEARN TODAY. BUILD TOMORROW. • 100% FREE ONLINE LEARNING", w / 2, 114, {
      align: "center",
    });

    // Heading
    doc.setFontSize(34);
    doc.setTextColor(15, 23, 42);
    doc.text("CERTIFICATE OF COMPLETION", w / 2, 175, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(14);
    doc.setTextColor(71, 85, 105);
    doc.text("This proudly certifies that", w / 2, 222, { align: "center" });

    // Student Name
    doc.setFont("helvetica", "bold");
    doc.setFontSize(32);
    doc.setTextColor(37, 99, 235);
    doc.text(cert.student_name, w / 2, 270, { align: "center" });

    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(1);
    doc.line(w / 2 - 190, 284, w / 2 + 190, 284);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(14);
    doc.setTextColor(71, 85, 105);
    doc.text("has successfully completed all modules, readings, and assessments for", w / 2, 318, {
      align: "center",
    });

    // Course Title
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(15, 23, 42);
    doc.text(cert.course_title, w / 2, 358, { align: "center", maxWidth: w - 160 });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Category: ${cert.category_name}  •  Level: ${cert.difficulty}  •  Duration: ${cert.duration_hours} Hours`,
      w / 2,
      392,
      { align: "center" }
    );

    // Signatures & Metadata
    const dateStr = new Date(cert.issued_at).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(cert.instructor_name, 165, 478, { align: "center" });
    doc.line(85, 486, 245, 486);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text("Lead Course Instructor", 165, 502, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text("Dr. Ananya Rao, Director", w - 165, 478, { align: "center" });
    doc.line(w - 245, 486, w - 85, 486);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text("Authorized Signature • SkillSphere", w - 165, 502, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(37, 99, 235);
    doc.text(`Certificate ID: ${cert.certificate_uid}   |   Issued: ${dateStr}`, w / 2, 534, {
      align: "center",
    });

    doc.save(`SkillSphere-Certificate-${cert.certificate_uid}.pdf`);
  };

  const handleShare = async () => {
    const url = window.location.href;
    await navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-sm text-slate-500">
        Verifying certificate record...
      </div>
    );
  }

  if (!cert) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <Award className="mx-auto h-12 w-12 text-slate-400" />
        <h1 className="mt-4 text-2xl font-extrabold">Certificate Not Found</h1>
        <p className="mt-2 text-sm text-slate-500">
          No verified SkillSphere certificate matches ID <strong>{uid}</strong>.
        </p>
        <Link
          href="/verify"
          className="mt-6 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white"
        >
          Try Verification Lookup
        </Link>
      </div>
    );
  }

  const formattedDate = new Date(cert.issued_at).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Top Action Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
          <ShieldCheck className="h-4 w-4" />
          <span>Verified SkillSphere Certificate • {cert.certificate_uid}</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Share2 className="h-4 w-4" />
            <span>{copied ? "Verification Link Copied!" : "Share Certificate"}</span>
          </button>
          <button
            onClick={downloadPdf}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-xs font-bold text-white shadow-md hover:opacity-95"
          >
            <Download className="h-4 w-4" />
            <span>Download as PDF</span>
          </button>
        </div>
      </div>

      {/* Rendered Certificate Design */}
      <div className="relative overflow-hidden rounded-3xl border-8 border-blue-600 bg-white p-8 shadow-2xl sm:p-14 dark:bg-slate-950">
        <div className="pointer-events-none absolute inset-3 rounded-2xl border-2 border-violet-500/40" />
        <div className="relative text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-lg">
            <GraduationCap className="h-8 w-8" />
          </div>
          <p className="mt-3 text-sm font-black uppercase tracking-[0.25em] text-blue-600 dark:text-blue-400">
            SkillSphere Academy
          </p>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
            Learn Today. Build Tomorrow.
          </p>

          <h1 className="mt-6 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Certificate of Completion
          </h1>
          <p className="mt-4 text-sm text-slate-500">This is to certify that</p>

          <p className="mt-2 text-3xl font-extrabold text-blue-600 sm:text-4xl dark:text-blue-400">
            {cert.student_name}
          </p>
          <div className="mx-auto mt-2 h-px w-64 bg-slate-200 dark:bg-slate-800" />

          <p className="mt-5 text-sm text-slate-500">
            has successfully completed all required modules, PDF study materials, and assessments for
          </p>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {cert.course_title}
          </h2>
          <p className="mt-1 text-xs font-medium text-slate-500">
            {cert.category_name} • {cert.difficulty} • {cert.duration_hours} Hours
          </p>

          <div className="mt-12 grid gap-8 border-t border-slate-100 pt-8 sm:grid-cols-3 dark:border-slate-800">
            <div>
              <p className="font-serif text-lg italic text-slate-800 dark:text-slate-200">
                {cert.instructor_name}
              </p>
              <div className="mx-auto mt-1 h-px w-40 bg-slate-300 dark:bg-slate-700" />
              <p className="mt-1 text-xs text-slate-500">Course Instructor</p>
            </div>

            <div className="flex flex-col items-center justify-center">
              <CheckCircle2 className="h-8 w-8 text-emerald-600" />
              <p className="mt-1 font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
                {cert.certificate_uid}
              </p>
              <p className="text-[11px] text-slate-400">Issued {formattedDate}</p>
            </div>

            <div>
              <p className="font-serif text-lg italic text-slate-800 dark:text-slate-200">
                Dr. Ananya Rao
              </p>
              <div className="mx-auto mt-1 h-px w-40 bg-slate-300 dark:bg-slate-700" />
              <p className="mt-1 text-xs text-slate-500">Authorized Signature • SkillSphere</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
