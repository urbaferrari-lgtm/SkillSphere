"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Edit3,
  FilePlus,
  HelpCircle,
  LayoutDashboard,
  MessageSquare,
  Plus,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAuth } from "@/components/Providers";

interface TeacherCourse {
  id: number;
  title: string;
  slug: string;
  short_description: string;
  overview: string;
  thumbnail_url: string;
  category_id: number;
  category_name: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  duration_hours: number;
  status: string;
  module_count: number;
  lesson_count: number;
  enrollment_count: number;
  completion_count: number;
  avg_rating: number;
  review_count: number;
}

interface CategoryOpt {
  id: number;
  name: string;
}

interface TeacherReview {
  id: number;
  rating: number;
  comment: string;
  teacher_reply: string;
  student_name: string;
  course_title: string;
  course_slug: string;
}

interface QuizStat {
  id: number;
  title: string;
  course_title: string;
  passing_score: number;
  attempt_count: number;
  avg_score: number;
  pass_count: number;
}

interface ManagedCourseDetail {
  course: TeacherCourse;
  curriculum: Array<{
    id: number;
    title: string;
    description: string;
    lessons: Array<{
      id: number;
      title: string;
      pdfs: Array<{ id: number; title: string; file_url: string; total_pages: number }>;
      articles: Array<{ id: number; title: string }>;
    }>;
    quizzes: Array<{
      id: number;
      title: string;
      passing_score: number;
      time_limit_minutes: number;
      questions: Array<{ id: number; question: string }>;
    }>;
  }>;
  finalQuizzes: Array<{
    id: number;
    title: string;
    passing_score: number;
    time_limit_minutes: number;
    questions: Array<{ id: number; question: string }>;
  }>;
  students: Array<{
    user_id: number;
    full_name: string;
    email: string;
    progressPercent: number;
    completedLessons: number;
    totalLessons: number;
    quizAttempts: number;
    avgQuizScore: number;
  }>;
}

type TeacherTab = "overview" | "courses" | "curriculum" | "students" | "reviews";

export default function TeacherDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [tab, setTab] = useState<TeacherTab>("overview");
  const [courses, setCourses] = useState<TeacherCourse[]>([]);
  const [categories, setCategories] = useState<CategoryOpt[]>([]);
  const [reviews, setReviews] = useState<TeacherReview[]>([]);
  const [quizStats, setQuizStats] = useState<QuizStat[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [managed, setManaged] = useState<ManagedCourseDetail | null>(null);
  const [statusMsg, setStatusMsg] = useState("");

  // Create / Edit Course state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [shortDesc, setShortDesc] = useState("");
  const [overview, setOverview] = useState("");
  const [categoryId, setCategoryId] = useState<number>(1);
  const [difficulty, setDifficulty] = useState<"Beginner" | "Intermediate" | "Advanced">("Beginner");
  const [durationHours, setDurationHours] = useState(12);
  const [skillsText, setSkillsText] = useState("Core Fundamentals, Practical Projects");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [uploadingThumb, setUploadingThumb] = useState(false);

  // Curriculum forms
  const [modTitle, setModTitle] = useState("");
  const [modDesc, setModDesc] = useState("");
  const [targetModId, setTargetModId] = useState<number>(0);
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonNotes, setLessonNotes] = useState("");
  const [uploadedPdfUrl, setUploadedPdfUrl] = useState("");
  const [uploadedPdfPages, setUploadedPdfPages] = useState(1);
  const [uploadingPdf, setUploadingPdf] = useState(false);

  // Article form
  const [targetLessonId, setTargetLessonId] = useState<number>(0);
  const [articleTitle, setArticleTitle] = useState("");
  const [articleSummary, setArticleSummary] = useState("");
  const [articleUrl, setArticleUrl] = useState("");

  // Quiz & Question form
  const [quizTargetModId, setQuizTargetModId] = useState<string>("final");
  const [quizTitle, setQuizTitle] = useState("Module Assessment");
  const [passingScore, setPassingScore] = useState(70);
  const [targetQuizId, setTargetQuizId] = useState<number>(0);
  const [qText, setQText] = useState("");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correctIdx, setCorrectIdx] = useState(0);
  const [explanation, setExplanation] = useState("");

  // Review reply
  const [replyText, setReplyText] = useState<Record<number, string>>({});

  const loadTeacherData = useCallback(async () => {
    const [tRes, cRes] = await Promise.all([
      fetch("/api/teacher/courses", { cache: "no-store" }),
      fetch("/api/categories", { cache: "no-store" }),
    ]);
    if (tRes.ok) {
      const td = await tRes.json();
      setCourses(td.courses ?? []);
      setReviews(td.reviews ?? []);
      setQuizStats(td.quizStats ?? []);
      if (!selectedCourseId && td.courses?.length > 0) {
        setSelectedCourseId(td.courses[0].id);
      }
    }
    if (cRes.ok) {
      const cd = await cRes.json();
      setCategories(cd.categories ?? []);
      if (cd.categories?.length > 0 && categoryId === 1) {
        setCategoryId(cd.categories[0].id);
      }
    }
  }, [selectedCourseId, categoryId]);

  const loadManagedCourse = useCallback(async (cid: number) => {
    const res = await fetch(`/api/teacher/courses/${cid}`, { cache: "no-store" });
    if (res.ok) {
      const d: ManagedCourseDetail = await res.json();
      setManaged(d);
      if (d.curriculum.length > 0) {
        setTargetModId(d.curriculum[0].id);
        const firstLesson = d.curriculum[0].lessons[0];
        if (firstLesson) setTargetLessonId(firstLesson.id);
      }
      const allQuizzes = [
        ...d.curriculum.flatMap((m) => m.quizzes),
        ...d.finalQuizzes,
      ];
      if (allQuizzes.length > 0) setTargetQuizId(allQuizzes[0].id);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user || (user.role !== "teacher" && user.role !== "admin")) {
      router.push("/login?next=/teacher");
      return;
    }
    loadTeacherData();
  }, [user, authLoading, router, loadTeacherData]);

  useEffect(() => {
    if (selectedCourseId) {
      loadManagedCourse(selectedCourseId);
    }
  }, [selectedCourseId, loadManagedCourse]);

  const handleThumbUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingThumb(true);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("kind", "thumbnail");
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const d = await res.json();
      if (res.ok) setThumbnailUrl(d.fileUrl);
      else setStatusMsg(d.error || "Thumbnail upload failed");
    } finally {
      setUploadingThumb(false);
    }
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPdf(true);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("kind", "pdf");
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const d = await res.json();
      if (res.ok) {
        setUploadedPdfUrl(d.fileUrl);
        setUploadedPdfPages(d.totalPages || 1);
        setStatusMsg(`Uploaded PDF (${d.totalPages} pages detected).`);
      } else {
        setStatusMsg(d.error || "PDF upload failed.");
      }
    } finally {
      setUploadingPdf(false);
    }
  };

  const saveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg("");
    const payload = {
      title,
      shortDescription: shortDesc,
      overview,
      categoryId,
      difficulty,
      durationHours,
      skills: skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      thumbnailUrl,
    };

    const res = editingId
      ? await fetch(`/api/teacher/courses/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
      : await fetch("/api/teacher/courses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

    const d = await res.json();
    if (!res.ok) {
      setStatusMsg(d.error || "Failed to save course.");
      return;
    }

    setStatusMsg(
      editingId
        ? "Course updated successfully!"
        : "Course created! Add modules, PDFs, and quizzes in the Curriculum tab."
    );
    setEditingId(null);
    setTitle("");
    setShortDesc("");
    setOverview("");
    setThumbnailUrl("");
    await loadTeacherData();
    if (d.course?.id) {
      setSelectedCourseId(d.course.id);
      setTab("curriculum");
    }
  };

  const startEdit = (c: TeacherCourse) => {
    setEditingId(c.id);
    setTitle(c.title);
    setShortDesc(c.short_description);
    setOverview(c.overview);
    setCategoryId(c.category_id);
    setDifficulty(c.difficulty);
    setDurationHours(c.duration_hours);
    setThumbnailUrl(c.thumbnail_url);
    setTab("courses");
  };

  const deleteCourse = async (cid: number) => {
    if (!confirm("Delete this course and all its modules, PDFs, and quizzes?")) return;
    const res = await fetch(`/api/teacher/courses/${cid}`, { method: "DELETE" });
    if (res.ok) {
      setStatusMsg("Course deleted.");
      if (selectedCourseId === cid) setSelectedCourseId(null);
      loadTeacherData();
    }
  };

  const callCurriculumApi = async (payload: Record<string, unknown>, successText: string) => {
    if (!selectedCourseId) return;
    const res = await fetch("/api/teacher/curriculum", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseId: selectedCourseId, ...payload }),
    });
    const d = await res.json();
    if (!res.ok) {
      setStatusMsg(d.error || "Action failed.");
      return;
    }
    setStatusMsg(successText);
    await loadManagedCourse(selectedCourseId);
    await loadTeacherData();
  };

  const submitReply = async (slug: string, reviewId: number) => {
    const reply = (replyText[reviewId] ?? "").trim();
    if (!reply) return;
    const res = await fetch(`/api/courses/${slug}/reviews`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewId, reply }),
    });
    if (res.ok) {
      setStatusMsg("Reply posted.");
      loadTeacherData();
    }
  };

  if (authLoading || !user) return null;

  const totalEnrollments = courses.reduce((s, c) => s + c.enrollment_count, 0);
  const totalCompletions = courses.reduce((s, c) => s + c.completion_count, 0);
  const completionRate =
    totalEnrollments > 0 ? Math.round((totalCompletions / totalEnrollments) * 100) : 0;

  const chartData = courses.slice(0, 6).map((c) => ({
    name: c.title.length > 15 ? c.title.slice(0, 14) + "…" : c.title,
    enrollments: c.enrollment_count,
    lessons: c.lesson_count,
  }));

  const sidebarItems: Array<{ id: TeacherTab; label: string; icon: React.ElementType }> = [
    { id: "overview", label: "Overview & Analytics", icon: LayoutDashboard },
    { id: "courses", label: "Create & Manage Courses", icon: BookOpen },
    { id: "curriculum", label: "Modules, PDFs & Quizzes", icon: FilePlus },
    { id: "students", label: "Student Progress", icon: Users },
    { id: "reviews", label: "Student Reviews", icon: MessageSquare },
  ];

  return (
    <div className="mx-auto flex max-w-[1500px] flex-col lg:flex-row">
      {/* Professional Sidebar */}
      <aside className="w-full shrink-0 border-b border-slate-200 bg-white p-5 lg:min-h-[calc(100vh-4rem)] lg:w-72 lg:border-b-0 lg:border-r dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6">
          <span className="rounded-full bg-violet-100 px-3 py-1 text-[11px] font-bold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
            Teacher Studio
          </span>
          <h2 className="mt-2 text-lg font-extrabold text-slate-900 dark:text-white">
            {user.full_name}
          </h2>
          <p className="text-xs text-slate-500">{user.headline}</p>
        </div>

        <nav className="space-y-1">
          {sidebarItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${
                  active
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                <item.icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {courses.length > 0 && (
          <div className="mt-8 border-t border-slate-100 pt-5 dark:border-slate-800">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Active Course Context
            </label>
            <select
              value={selectedCourseId ?? ""}
              onChange={(e) => setSelectedCourseId(Number(e.target.value))}
              className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8">
        {statusMsg && (
          <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-800 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
            {statusMsg}
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {tab === "overview" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Instructor Overview &amp; Analytics
            </h1>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                { label: "My Courses", value: courses.length, icon: BookOpen },
                { label: "Enrolled Students", value: totalEnrollments, icon: Users },
                { label: "Completion Rate", value: `${completionRate}%`, icon: BarChart3 },
                { label: "Student Reviews", value: reviews.length, icon: MessageSquare },
              ].map((stat, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <stat.icon className="h-5 w-5 text-blue-600" />
                  <p className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white">
                    {stat.value}
                  </p>
                  <p className="text-xs text-slate-500">{stat.label}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Enrollments by Course
                </h3>
                <div className="mt-4 h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="enrollments" fill="#7C3AED" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Quiz Performance Summary
                </h3>
                <div className="mt-4 max-h-60 space-y-2.5 overflow-y-auto">
                  {quizStats.slice(0, 6).map((qs) => (
                    <div
                      key={qs.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800"
                    >
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">{qs.title}</p>
                        <p className="text-[11px] text-slate-500">
                          {qs.course_title} • Pass ≥ {qs.passing_score}%
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-blue-600">{qs.avg_score}% avg</p>
                        <p className="text-[11px] text-slate-400">{qs.attempt_count} attempts</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CREATE & MANAGE COURSES */}
        {tab === "courses" && (
          <div className="space-y-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {editingId ? "Edit Course Details" : "Create a New Free Course"}
              </h2>
              <form onSubmit={saveCourse} className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                    Course Title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Modern TypeScript & System Design"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                    Category
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                      Difficulty
                    </label>
                    <select
                      value={difficulty}
                      onChange={(e) =>
                        setDifficulty(e.target.value as "Beginner" | "Intermediate" | "Advanced")
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                      Duration (Hours)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={durationHours}
                      onChange={(e) => setDurationHours(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                    Short Description
                  </label>
                  <input
                    type="text"
                    required
                    value={shortDesc}
                    onChange={(e) => setShortDesc(e.target.value)}
                    placeholder="Concise summary displayed on course marketplace cards"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                    Full Course Overview
                  </label>
                  <textarea
                    rows={3}
                    value={overview}
                    onChange={(e) => setOverview(e.target.value)}
                    placeholder="Detailed syllabus overview and outcomes..."
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                    Skills Covered (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                    Upload Course Thumbnail (Optional)
                  </label>
                  <div className="mt-1 flex items-center gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                      <Upload className="h-4 w-4 text-blue-600" />
                      <span>{uploadingThumb ? "Uploading..." : "Choose Image"}</span>
                      <input
                        type="file"
                        accept=".png,.jpg,.jpeg,.webp,.svg"
                        onChange={handleThumbUpload}
                        className="hidden"
                      />
                    </label>
                    {thumbnailUrl && (
                      <span className="truncate text-xs font-semibold text-emerald-600">
                        Uploaded ✓
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 sm:col-span-2">
                  <button
                    type="submit"
                    className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
                  >
                    {editingId ? "Save Changes" : "Publish Course"}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setTitle("");
                        setShortDesc("");
                        setOverview("");
                      }}
                      className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* Course List */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                My Courses ({courses.length})
              </h3>
              <div className="mt-4 space-y-3">
                {courses.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-100 p-4 dark:border-slate-800"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={c.thumbnail_url}
                        alt={c.title}
                        className="h-14 w-24 rounded-lg object-cover"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-slate-900 dark:text-white">{c.title}</h4>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              c.status === "approved"
                                ? "bg-emerald-100 text-emerald-700"
                                : c.status === "pending"
                                ? "bg-amber-100 text-amber-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {c.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          {c.category_name} • {c.module_count} modules • {c.lesson_count} topics •{" "}
                          {c.enrollment_count} students
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedCourseId(c.id);
                          setTab("curriculum");
                        }}
                        className="rounded-lg bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-700 hover:bg-violet-100 dark:bg-violet-950/60 dark:text-violet-300"
                      >
                        Curriculum &amp; PDFs
                      </button>
                      <button
                        onClick={() => startEdit(c)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        onClick={() => deleteCourse(c.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CURRICULUM, PDFs & QUIZZES */}
        {tab === "curriculum" && managed && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  Curriculum, PDFs &amp; Quizzes: {managed.course.title}
                </h1>
                <p className="text-xs text-slate-500">
                  Add modules, topics, upload real PDF study materials, add articles, and configure
                  quizzes.
                </p>
              </div>
              <Link
                href={`/learn/${managed.course.slug}`}
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
              >
                Preview Learning Portal
              </Link>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Add Module */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <Plus className="h-4 w-4 text-blue-600" /> Add Module
                </h3>
                <div className="mt-3 space-y-3">
                  <input
                    type="text"
                    value={modTitle}
                    onChange={(e) => setModTitle(e.target.value)}
                    placeholder="Module title (e.g. Module 6: Testing)"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    type="text"
                    value={modDesc}
                    onChange={(e) => setModDesc(e.target.value)}
                    placeholder="Short module description"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    onClick={async () => {
                      await callCurriculumApi(
                        { action: "add_module", title: modTitle, description: modDesc },
                        "Module added!"
                      );
                      setModTitle("");
                      setModDesc("");
                    }}
                    className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white"
                  >
                    Create Module
                  </button>
                </div>
              </div>

              {/* Add Topic + Upload Real PDF */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <Upload className="h-4 w-4 text-violet-600" /> Add Topic &amp; Upload PDF
                </h3>
                <div className="mt-3 space-y-3">
                  <select
                    value={targetModId}
                    onChange={(e) => setTargetModId(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {managed.curriculum.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={lessonTitle}
                    onChange={(e) => setLessonTitle(e.target.value)}
                    placeholder="Topic title (e.g. Unit Testing with Vitest)"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    type="text"
                    value={lessonNotes}
                    onChange={(e) => setLessonNotes(e.target.value)}
                    placeholder="Important study notes for learners"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                      <Upload className="h-3.5 w-3.5 text-blue-600" />
                      <span>{uploadingPdf ? "Uploading PDF..." : "Upload Real .PDF"}</span>
                      <input
                        type="file"
                        accept=".pdf,application/pdf"
                        onChange={handlePdfUpload}
                        className="hidden"
                      />
                    </label>
                    {uploadedPdfUrl && (
                      <span className="text-xs font-semibold text-emerald-600">
                        PDF Ready ({uploadedPdfPages} pages) ✓
                      </span>
                    )}
                  </div>
                  <button
                    onClick={async () => {
                      await callCurriculumApi(
                        {
                          action: "add_lesson",
                          moduleId: targetModId,
                          title: lessonTitle,
                          importantNotes: lessonNotes,
                          pdfUrl: uploadedPdfUrl || undefined,
                          totalPages: uploadedPdfPages,
                        },
                        "Topic and PDF saved!"
                      );
                      setLessonTitle("");
                      setLessonNotes("");
                      setUploadedPdfUrl("");
                    }}
                    className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white"
                  >
                    Add Topic
                  </button>
                </div>
              </div>

              {/* Add Related Article */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Attach Related Article to Topic
                </h3>
                <div className="mt-3 space-y-3">
                  <select
                    value={targetLessonId}
                    onChange={(e) => setTargetLessonId(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {managed.curriculum.flatMap((m) =>
                      m.lessons.map((l) => (
                        <option key={l.id} value={l.id}>
                          {m.title} → {l.title}
                        </option>
                      ))
                    )}
                  </select>
                  <input
                    type="text"
                    value={articleTitle}
                    onChange={(e) => setArticleTitle(e.target.value)}
                    placeholder="Article Title"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    type="text"
                    value={articleSummary}
                    onChange={(e) => setArticleSummary(e.target.value)}
                    placeholder="Summary / Study Content"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    type="url"
                    value={articleUrl}
                    onChange={(e) => setArticleUrl(e.target.value)}
                    placeholder="External Resource URL (optional)"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    onClick={async () => {
                      await callCurriculumApi(
                        {
                          action: "add_article",
                          lessonId: targetLessonId,
                          title: articleTitle,
                          summary: articleSummary,
                          content: articleSummary,
                          externalUrl: articleUrl,
                        },
                        "Article attached to topic!"
                      );
                      setArticleTitle("");
                      setArticleSummary("");
                      setArticleUrl("");
                    }}
                    className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white"
                  >
                    Add Article
                  </button>
                </div>
              </div>

              {/* Configure Quiz & Add Questions */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <HelpCircle className="h-4 w-4 text-amber-500" /> Quiz &amp; Passing Score Builder
                </h3>
                <div className="mt-3 space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={quizTargetModId}
                      onChange={(e) => setQuizTargetModId(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="final">Final Course Assessment</option>
                      {managed.curriculum.map((m) => (
                        <option key={m.id} value={String(m.id)}>
                          Module: {m.title}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={10}
                      max={100}
                      value={passingScore}
                      onChange={(e) => setPassingScore(Number(e.target.value))}
                      placeholder="Pass %"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={quizTitle}
                      onChange={(e) => setQuizTitle(e.target.value)}
                      placeholder="Quiz Title"
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                    <button
                      onClick={() =>
                        callCurriculumApi(
                          {
                            action: "upsert_quiz",
                            isFinalAssessment: quizTargetModId === "final",
                            moduleId: quizTargetModId === "final" ? null : Number(quizTargetModId),
                            title: quizTitle,
                            passingScore,
                          },
                          "Quiz settings saved!"
                        )
                      }
                      className="rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white"
                    >
                      Save Quiz
                    </button>
                  </div>

                  <hr className="border-slate-100 dark:border-slate-800" />
                  <p className="text-xs font-bold text-slate-500">Add Question to Existing Quiz:</p>
                  <select
                    value={targetQuizId}
                    onChange={(e) => setTargetQuizId(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    {managed.curriculum.flatMap((m) =>
                      m.quizzes.map((q) => (
                        <option key={q.id} value={q.id}>
                          {q.title} ({q.questions.length} Qs • Pass {q.passing_score}%)
                        </option>
                      ))
                    )}
                    {managed.finalQuizzes.map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.title} ({q.questions.length} Qs • Pass {q.passing_score}%)
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={qText}
                    onChange={(e) => setQText(e.target.value)}
                    placeholder="Question prompt"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={optA}
                      onChange={(e) => setOptA(e.target.value)}
                      placeholder="Option A"
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                    <input
                      type="text"
                      value={optB}
                      onChange={(e) => setOptB(e.target.value)}
                      placeholder="Option B"
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                    <input
                      type="text"
                      value={optC}
                      onChange={(e) => setOptC(e.target.value)}
                      placeholder="Option C"
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                    <input
                      type="text"
                      value={optD}
                      onChange={(e) => setOptD(e.target.value)}
                      placeholder="Option D"
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={correctIdx}
                      onChange={(e) => setCorrectIdx(Number(e.target.value))}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value={0}>Correct: A</option>
                      <option value={1}>Correct: B</option>
                      <option value={2}>Correct: C</option>
                      <option value={3}>Correct: D</option>
                    </select>
                    <input
                      type="text"
                      value={explanation}
                      onChange={(e) => setExplanation(e.target.value)}
                      placeholder="Explanation shown after submission"
                      className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <button
                    onClick={async () => {
                      await callCurriculumApi(
                        {
                          action: "add_question",
                          quizId: targetQuizId,
                          question: qText,
                          options: [optA, optB, optC, optD],
                          correctIndex: correctIdx,
                          explanation,
                        },
                        "Question added to quiz!"
                      );
                      setQText("");
                      setOptA("");
                      setOptB("");
                      setOptC("");
                      setOptD("");
                      setExplanation("");
                    }}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
                  >
                    Add Question
                  </button>
                </div>
              </div>
            </div>

            {/* Live Curriculum Outline */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Current Course Structure
              </h3>
              <div className="mt-4 space-y-3">
                {managed.curriculum.map((m, idx) => (
                  <div key={m.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        Module {idx + 1}: {m.title}
                      </h4>
                      <button
                        onClick={() =>
                          callCurriculumApi(
                            { action: "delete_item", itemType: "module", itemId: m.id },
                            "Module deleted."
                          )
                        }
                        className="text-xs font-semibold text-red-600 hover:underline"
                      >
                        Delete Module
                      </button>
                    </div>
                    <div className="mt-2 space-y-1.5 pl-3">
                      {m.lessons.map((l) => (
                        <div key={l.id} className="flex items-center justify-between text-xs">
                          <span className="text-slate-700 dark:text-slate-300">
                            • {l.title} ({l.pdfs.length} PDF, {l.articles.length} Articles)
                          </span>
                          <button
                            onClick={() =>
                              callCurriculumApi(
                                { action: "delete_item", itemType: "lesson", itemId: l.id },
                                "Lesson deleted."
                              )
                            }
                            className="text-red-500 hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: STUDENT PROGRESS */}
        {tab === "students" && managed && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Enrolled Students — {managed.course.title}
            </h1>
            <div className="mt-5 overflow-x-auto">
              {managed.students.length === 0 ? (
                <p className="text-sm text-slate-500">No students enrolled in this course yet.</p>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800">
                      <th className="pb-3">Student</th>
                      <th className="pb-3">Email</th>
                      <th className="pb-3">Progress</th>
                      <th className="pb-3">Topics</th>
                      <th className="pb-3">Quiz Avg</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {managed.students.map((st) => (
                      <tr key={st.user_id}>
                        <td className="py-3 font-bold text-slate-900 dark:text-white">
                          {st.full_name}
                        </td>
                        <td className="py-3 text-xs text-slate-500">{st.email}</td>
                        <td className="py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full bg-emerald-500"
                                style={{ width: `${st.progressPercent}%` }}
                              />
                            </div>
                            <span className="text-xs font-bold">{st.progressPercent}%</span>
                          </div>
                        </td>
                        <td className="py-3 text-xs">
                          {st.completedLessons}/{st.totalLessons}
                        </td>
                        <td className="py-3 text-xs font-bold text-blue-600">
                          {st.avgQuizScore}% ({st.quizAttempts} attempts)
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: REVIEWS */}
        {tab === "reviews" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Student Reviews &amp; Responses
            </h1>
            <div className="mt-5 space-y-4">
              {reviews.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-slate-100 p-4 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {r.student_name} on <em>{r.course_title}</em>
                    </span>
                    <span className="font-bold text-amber-500">{r.rating} / 5 ★</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{r.comment}</p>
                  {r.teacher_reply ? (
                    <p className="mt-2 rounded-lg bg-blue-50 p-2.5 text-xs text-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
                      <strong>Your Reply:</strong> {r.teacher_reply}
                    </p>
                  ) : (
                    <div className="mt-3 flex gap-2">
                      <input
                        type="text"
                        value={replyText[r.id] ?? ""}
                        onChange={(e) => setReplyText({ ...replyText, [r.id]: e.target.value })}
                        placeholder="Write a helpful response..."
                        className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                      <button
                        onClick={() => submitReply(r.course_slug, r.id)}
                        className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        Reply
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
