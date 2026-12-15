"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  Award,
  BookOpen,
  CheckCircle2,
  FileText,
  Layers,
  MessageSquare,
  Shield,
  Star,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/Providers";

interface AdminOverview {
  stats: {
    totalUsers: number;
    totalStudents: number;
    totalTeachers: number;
    totalCourses: number;
    pendingCourses: number;
    totalEnrollments: number;
    totalCertificates: number;
    totalPdfs: number;
  };
  users: Array<{
    id: number;
    username: string;
    email: string;
    full_name: string;
    role: string;
    is_active: number;
    enrolled_count: number;
    courses_created: number;
  }>;
  courses: Array<{
    id: number;
    title: string;
    slug: string;
    category_name: string;
    instructor_name: string;
    difficulty: string;
    status: string;
    is_featured: number;
    enrollment_count: number;
    lesson_count: number;
  }>;
  categories: Array<{
    id: number;
    name: string;
    slug: string;
    description: string;
    color: string;
    course_count: number;
  }>;
  materials: Array<{
    id: number;
    title: string;
    file_url: string;
    total_pages: number;
    lesson_title: string;
    course_title: string;
    uploaded_by_name: string | null;
  }>;
  reviews: Array<{
    id: number;
    rating: number;
    comment: string;
    student_name: string;
    course_title: string;
  }>;
  certificates: Array<{
    id: number;
    certificate_uid: string;
    student_name: string;
    course_title: string;
    issued_at: string;
  }>;
  activityLogs: Array<{
    id: number;
    action: string;
    details: string;
    user_name: string | null;
    user_role: string | null;
    created_at: string;
  }>;
}

type AdminTab =
  | "courses"
  | "users"
  | "categories"
  | "materials"
  | "reviews"
  | "certificates"
  | "activity";

export default function AdminDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [tab, setTab] = useState<AdminTab>("courses");
  const [msg, setMsg] = useState("");
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catColor, setCatColor] = useState("#2563EB");

  const loadOverview = useCallback(async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (res.ok) setData(await res.json());
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== "admin") {
      router.push("/login?next=/admin");
      return;
    }
    loadOverview();
  }, [user, authLoading, router, loadOverview]);

  const runAction = async (payload: Record<string, unknown>, message: string) => {
    const res = await fetch("/api/admin/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setMsg(message);
      loadOverview();
    }
  };

  if (authLoading || !user || !data) {
    return (
      <div className="py-20 text-center text-sm text-slate-500">
        Loading Admin Control Panel...
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ElementType }> = [
    { id: "courses", label: `Courses (${data.courses.length})`, icon: BookOpen },
    { id: "users", label: `Students & Teachers (${data.users.length})`, icon: Users },
    { id: "categories", label: `Categories (${data.categories.length})`, icon: Layers },
    { id: "materials", label: `PDF Materials (${data.materials.length})`, icon: FileText },
    { id: "reviews", label: `Reviews (${data.reviews.length})`, icon: MessageSquare },
    { id: "certificates", label: `Certificates (${data.certificates.length})`, icon: Award },
    { id: "activity", label: "Platform Activity", icon: Activity },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-slate-900 to-blue-900 p-7 text-white shadow-lg">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
            <Shield className="h-3.5 w-3.5 text-emerald-300" />
            <span>SkillSphere Admin Panel</span>
          </span>
          <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
            Platform Operations &amp; Governance
          </h1>
          <p className="mt-1 text-xs text-slate-300">
            Approve courses, manage students &amp; teachers, curate categories, and verify certificates.
          </p>
        </div>
        {data.stats.pendingCourses > 0 && (
          <div className="rounded-2xl bg-amber-500/20 px-4 py-3 text-xs font-bold text-amber-200 ring-1 ring-amber-400/40">
            {data.stats.pendingCourses} Course(s) Awaiting Approval
          </div>
        )}
      </div>

      {/* Platform KPI Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Total Students", value: data.stats.totalStudents, sub: `${data.stats.totalTeachers} Teachers` },
          { label: "Total Courses", value: data.stats.totalCourses, sub: `${data.stats.pendingCourses} Pending` },
          { label: "Enrollments", value: data.stats.totalEnrollments, sub: `${data.stats.totalPdfs} PDFs hosted` },
          { label: "Certificates", value: data.stats.totalCertificates, sub: "Verified Credentials" },
        ].map((s, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <p className="text-xs font-semibold text-slate-500">{s.label}</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">{s.value}</p>
            <p className="mt-1 text-[11px] font-medium text-blue-600 dark:text-blue-400">{s.sub}</p>
          </div>
        ))}
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
          {msg}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
              tab === t.id
                ? "bg-blue-600 text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            }`}
          >
            <t.icon className="h-4 w-4" />
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* TAB: COURSES APPROVAL & MANAGEMENT */}
      {tab === "courses" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Course Approvals &amp; Catalog
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <th className="pb-3">Course</th>
                  <th className="pb-3">Instructor</th>
                  <th className="pb-3">Category</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3">Featured</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.courses.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 pr-3 font-bold text-slate-900 dark:text-white">
                      <Link href={`/courses/${c.slug}`} className="hover:text-blue-600">
                        {c.title}
                      </Link>
                      <span className="block text-[10px] font-normal text-slate-400">
                        {c.lesson_count} topics • {c.enrollment_count} enrolled
                      </span>
                    </td>
                    <td className="py-3 text-slate-600 dark:text-slate-300">{c.instructor_name}</td>
                    <td className="py-3 text-slate-500">{c.category_name}</td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          c.status === "approved"
                            ? "bg-emerald-100 text-emerald-700"
                            : c.status === "pending"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="py-3">
                      <button
                        onClick={() =>
                          runAction({ action: "toggle_featured", courseId: c.id }, "Updated featured flag.")
                        }
                        className={`rounded-lg px-2 py-1 text-[10px] font-bold ${
                          c.is_featured
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-500 dark:bg-slate-800"
                        }`}
                      >
                        {c.is_featured ? "★ Featured" : "Standard"}
                      </button>
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        {c.status !== "approved" && (
                          <button
                            onClick={() =>
                              runAction(
                                { action: "course_status", courseId: c.id, status: "approved" },
                                `Approved "${c.title}"`
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Approve
                          </button>
                        )}
                        {c.status !== "rejected" && (
                          <button
                            onClick={() =>
                              runAction(
                                { action: "course_status", courseId: c.id, status: "rejected" },
                                `Rejected "${c.title}"`
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-100 dark:bg-red-950/40"
                          >
                            <XCircle className="h-3 w-3" /> Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: USERS */}
      {tab === "users" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Manage Students &amp; Teachers
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <th className="pb-3">Name &amp; Username</th>
                  <th className="pb-3">Email</th>
                  <th className="pb-3">Role</th>
                  <th className="pb-3">Activity</th>
                  <th className="pb-3">Account</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 font-bold text-slate-900 dark:text-white">
                      {u.full_name}{" "}
                      <span className="font-normal text-slate-400">@{u.username}</span>
                    </td>
                    <td className="py-3 text-slate-500">{u.email}</td>
                    <td className="py-3">
                      <select
                        value={u.role}
                        onChange={(e) =>
                          runAction(
                            { action: "user_update", userId: u.id, role: e.target.value },
                            `Updated role for ${u.full_name}`
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                      >
                        <option value="student">Student</option>
                        <option value="teacher">Teacher</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="py-3 text-slate-500">
                      {u.enrolled_count} enrolled • {u.courses_created} taught
                    </td>
                    <td className="py-3">
                      <button
                        onClick={() =>
                          runAction(
                            { action: "user_update", userId: u.id, isActive: u.is_active !== 1 },
                            `Updated status for ${u.full_name}`
                          )
                        }
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          u.is_active === 1
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {u.is_active === 1 ? "Active" : "Suspended"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: CATEGORIES */}
      {tab === "categories" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Add Course Category
            </h2>
            <div className="mt-4 flex flex-wrap gap-3">
              <input
                type="text"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Category Name"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
              <input
                type="text"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Short description"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
              <input
                type="color"
                value={catColor}
                onChange={(e) => setCatColor(e.target.value)}
                className="h-10 w-12 rounded-xl border border-slate-200"
              />
              <button
                onClick={async () => {
                  await runAction(
                    { action: "add_category", name: catName, description: catDesc, color: catColor },
                    "Category added!"
                  );
                  setCatName("");
                  setCatDesc("");
                }}
                className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white"
              >
                Add Category
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.categories.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: c.color }} />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{c.name}</h3>
                </div>
                <p className="mt-1 text-xs text-slate-500">{c.description}</p>
                <p className="mt-2 text-xs font-bold text-blue-600">{c.course_count} courses</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: MATERIALS */}
      {tab === "materials" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Hosted PDF Study Materials
          </h2>
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {data.materials.map((m) => (
              <div key={m.id} className="flex items-center justify-between py-3 text-xs">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{m.title}</p>
                  <p className="text-slate-500">
                    {m.course_title} → {m.lesson_title} • {m.total_pages} pages
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <a
                    href={m.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-blue-600 hover:underline"
                  >
                    Open PDF
                  </a>
                  <button
                    onClick={() =>
                      runAction({ action: "delete_pdf", pdfId: m.id }, "Removed PDF material.")
                    }
                    className="text-red-600 hover:underline"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: REVIEWS */}
      {tab === "reviews" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Moderate Course Reviews
          </h2>
          <div className="mt-4 space-y-3">
            {data.reviews.map((r) => (
              <div
                key={r.id}
                className="flex items-start justify-between gap-4 rounded-xl border border-slate-100 p-4 dark:border-slate-800"
              >
                <div className="text-xs">
                  <p className="font-bold text-slate-900 dark:text-white">
                    {r.student_name} • {r.course_title}{" "}
                    <span className="ml-2 inline-flex items-center text-amber-500">
                      <Star className="mr-0.5 h-3 w-3 fill-amber-400" /> {r.rating}/5
                    </span>
                  </p>
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{r.comment}</p>
                </div>
                <button
                  onClick={() =>
                    runAction({ action: "delete_review", reviewId: r.id }, "Review deleted.")
                  }
                  className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: CERTIFICATES */}
      {tab === "certificates" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Issued Certificates Registry
          </h2>
          <div className="mt-4 space-y-3">
            {data.certificates.map((cert) => (
              <div
                key={cert.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-4 text-xs dark:border-slate-800"
              >
                <div>
                  <p className="font-mono font-bold text-blue-600">{cert.certificate_uid}</p>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {cert.student_name} — {cert.course_title}
                  </p>
                  <p className="text-slate-400">
                    Issued {new Date(cert.issued_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link
                    href={`/certificates/${cert.certificate_uid}`}
                    className="rounded-lg bg-blue-600 px-3 py-1.5 font-bold text-white"
                  >
                    View
                  </Link>
                  <button
                    onClick={() =>
                      runAction(
                        { action: "delete_certificate", certificateId: cert.id },
                        "Certificate revoked."
                      )
                    }
                    className="rounded-lg bg-red-50 px-3 py-1.5 font-bold text-red-600"
                  >
                    Revoke
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: ACTIVITY */}
      {tab === "activity" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Recent Platform Activity
          </h2>
          <div className="mt-4 space-y-2.5">
            {data.activityLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-2.5 text-xs dark:border-slate-800"
              >
                <div>
                  <span className="font-bold text-blue-600">{log.action}</span>
                  <span className="mx-2 text-slate-300">•</span>
                  <span className="text-slate-800 dark:text-slate-200">{log.details}</span>
                  {log.user_name && (
                    <span className="ml-2 text-slate-400">
                      ({log.user_name} / {log.user_role})
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-slate-400">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
