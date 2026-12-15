"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Award, CheckCircle2, Search, ShieldAlert } from "lucide-react";

interface VerifiedCert {
  certificate_uid: string;
  student_name: string;
  course_title: string;
  instructor_name: string;
  category_name: string;
  issued_at: string;
}

export default function VerifyCertificatePage() {
  const [uid, setUid] = useState("SS-2026-DEMO01");
  const [result, setResult] = useState<VerifiedCert | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(false);

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid.trim()) return;
    setLoading(true);
    setNotFound(false);
    setResult(null);
    try {
      const res = await fetch(`/api/certificates/${encodeURIComponent(uid.trim())}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        setNotFound(true);
      } else {
        const d = await res.json();
        setResult(d.certificate);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
          <Award className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-white">
          Verify a SkillSphere Certificate
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter a unique Certificate ID (try sample ID <code className="font-mono font-bold">SS-2026-DEMO01</code>)
          to verify authenticity.
        </p>

        <form onSubmit={verify} className="mt-6 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={uid}
              onChange={(e) => setUid(e.target.value)}
              placeholder="e.g. SS-2026-DEMO01"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 font-mono text-sm uppercase dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            {loading ? "Checking..." : "Verify"}
          </button>
        </form>

        {result && (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
              <span className="text-sm font-extrabold">Authentic Certificate Verified</span>
            </div>
            <dl className="mt-4 grid gap-2 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Recipient</dt>
                <dd className="font-bold text-slate-900 dark:text-white">{result.student_name}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Certificate ID</dt>
                <dd className="font-mono font-bold text-slate-900 dark:text-white">
                  {result.certificate_uid}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Course Title</dt>
                <dd className="font-bold text-slate-900 dark:text-white">{result.course_title}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Instructor &amp; Issue Date</dt>
                <dd className="font-semibold text-slate-700 dark:text-slate-300">
                  {result.instructor_name} • {new Date(result.issued_at).toLocaleDateString()}
                </dd>
              </div>
            </dl>
            <Link
              href={`/certificates/${result.certificate_uid}`}
              className="mt-4 inline-block rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              Open Full Certificate
            </Link>
          </div>
        )}

        {notFound && (
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300">
            <ShieldAlert className="h-5 w-5 shrink-0" />
            <span>No certificate found matching &ldquo;{uid}&rdquo;. Please check the ID and try again.</span>
          </div>
        )}
      </div>
    </div>
  );
}
