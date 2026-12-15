"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Circle,
  ExternalLink,
  FileText,
  HelpCircle,
  Lightbulb,
  Menu,
  MessageSquare,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { PdfStudyViewer } from "@/components/PdfStudyViewer";
import { QuizRunner } from "@/components/QuizRunner";

interface PdfMaterial {
  id: number;
  title: string;
  file_url: string;
  total_pages: number;
  required_pages: number;
  min_read_seconds: number;
}

interface ArticleItem {
  id: number;
  title: string;
  summary: string;
  content: string;
  external_url: string;
  source_name: string;
  read_minutes: number;
}

interface LessonItem {
  id: number;
  moduleId: number;
  title: string;
  sortOrder: number;
  estimatedMinutes: number;
  learningObjectives: string[];
  importantNotes: string;
  pdfs: PdfMaterial[];
  articles: ArticleItem[];
  progress: {
    pagesViewed: number[];
    maxPageReached: number;
    activeReadSeconds: number;
    isCompleted: boolean;
    completedVia: string | null;
  };
}

interface ModuleItem {
  id: number;
  title: string;
  description: string;
  sort_order: number;
  lessons: LessonItem[];
  quiz: {
    id: number;
    title: string;
    passing_score: number;
    question_count: number;
    bestScore: number | null;
    passed: boolean;
  } | null;
}

interface CourseSummary {
  totalModules: number;
  completedModules: number;
  totalLessons: number;
  completedLessons: number;
  completedPdfs: number;
  remainingLessons: number;
  progressPercent: number;
  finalQuizId: number | null;
  finalQuizPassed: boolean;
  hasCertificate: boolean;
  certificateUid: string | null;
  lastLessonTitle: string | null;
  modules: Array<{
    id: number;
    title: string;
    totalLessons: number;
    completedLessons: number;
    progressPercent: number;
    quizPassed: boolean;
  }>;
}

interface DiscussionItem {
  id: number;
  lesson_id: number | null;
  user_name: string;
  user_role: string;
  content: string;
  created_at: string;
}

export default function LearningPortalPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [course, setCourse] = useState<{
    id: number;
    title: string;
    slug: string;
    category_name: string;
    instructor_name: string;
  } | null>(null);
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [finalAssessment, setFinalAssessment] = useState<{
    id: number;
    title: string;
    passing_score: number;
    question_count: number;
    bestScore: number | null;
    passed: boolean;
  } | null>(null);
  const [summary, setSummary] = useState<CourseSummary | null>(null);
  const [discussions, setDiscussions] = useState<DiscussionItem[]>([]);

  const [activeView, setActiveView] = useState<
    { type: "lesson"; lessonId: number } | { type: "quiz"; quizId: number }
  >({ type: "lesson", lessonId: 0 });
  const [expandedModules, setExpandedModules] = useState<Record<number, boolean>>({});
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [openArticleId, setOpenArticleId] = useState<number | null>(null);
  const [commentText, setCommentText] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [newCertUid, setNewCertUid] = useState<string | null>(null);

  const loadPortal = useCallback(
    async (preserveSelection = false) => {
      try {
        const res = await fetch(`/api/learn/${slug}`, { cache: "no-store" });
        if (res.status === 401) {
          router.push(`/login?next=/learn/${slug}`);
          return;
        }
        if (res.status === 403) {
          router.push(`/courses/${slug}`);
          return;
        }
        if (!res.ok) {
          setError("Unable to load course portal.");
          return;
        }
        const d = await res.json();
        setCourse(d.course);
        setModules(d.modules ?? []);
        setFinalAssessment(d.finalAssessment ?? null);
        setSummary(d.summary ?? null);
        setDiscussions(d.discussions ?? []);

        if (!preserveSelection) {
          const allLessons: LessonItem[] = (d.modules ?? []).flatMap((m: ModuleItem) => m.lessons);
          const targetId =
            d.lastLessonId && allLessons.some((l) => l.id === d.lastLessonId)
              ? d.lastLessonId
              : allLessons[0]?.id ?? 0;
          setActiveView({ type: "lesson", lessonId: targetId });

          const exp: Record<number, boolean> = {};
          for (const m of d.modules ?? []) {
            exp[m.id] = true;
          }
          setExpandedModules(exp);
        }
      } finally {
        setLoading(false);
      }
    },
    [slug, router]
  );

  useEffect(() => {
    loadPortal(false);
  }, [loadPortal]);

  const flatLessons = useMemo(() => modules.flatMap((m) => m.lessons), [modules]);

  const activeLesson = useMemo(() => {
    if (activeView.type !== "lesson") return null;
    return flatLessons.find((l) => l.id === activeView.lessonId) ?? flatLessons[0] ?? null;
  }, [activeView, flatLessons]);

  const activeLessonIndex = activeLesson
    ? flatLessons.findIndex((l) => l.id === activeLesson.id)
    : -1;

  const handleProgressUpdate = useCallback(
    (payload: {
      pagesViewed: number[];
      activeReadSeconds: number;
      isCompleted: boolean;
      completedVia: string | null;
      autoCompletedNow: boolean;
      summary: unknown;
      certificateUid: string | null;
    }) => {
      if (payload.summary) {
        setSummary(payload.summary as CourseSummary);
      }
      if (payload.certificateUid) {
        setNewCertUid(payload.certificateUid);
      }
      if (activeLesson) {
        setModules((prev) =>
          prev.map((m) => ({
            ...m,
            lessons: m.lessons.map((l) =>
              l.id === activeLesson.id
                ? {
                    ...l,
                    progress: {
                      ...l.progress,
                      pagesViewed: payload.pagesViewed,
                      activeReadSeconds: payload.activeReadSeconds,
                      isCompleted: payload.isCompleted,
                      completedVia: payload.completedVia,
                    },
                  }
                : l
            ),
          }))
        );
      }
    },
    [activeLesson]
  );

  const handleQuizSubmitted = useCallback(
    (payload: { summary: unknown; certificateUid: string | null }) => {
      if (payload.summary) setSummary(payload.summary as CourseSummary);
      if (payload.certificateUid) setNewCertUid(payload.certificateUid);
      loadPortal(true);
    },
    [loadPortal]
  );

  const postDiscussion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!course || !commentText.trim()) return;
    setPostingComment(true);
    try {
      const res = await fetch("/api/discussions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: course.id,
          lessonId: activeLesson?.id ?? null,
          content: commentText,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        setDiscussions((prev) => [d.discussion, ...prev]);
        setCommentText("");
      }
    } finally {
      setPostingComment(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center text-sm text-slate-500">
        Loading SkillSphere Learning Portal...
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <p className="text-lg font-bold text-red-600">{error || "Course unavailable."}</p>
        <Link href="/courses" className="mt-4 inline-block text-blue-600 hover:underline">
          Back to Courses
        </Link>
      </div>
    );
  }

  const certUid = newCertUid || summary?.certificateUid;

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120]">
      {/* Top Portal Sub-bar */}
      <div className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle curriculum sidebar"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <Link
              href={`/courses/${course.slug}`}
              className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-blue-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Course Info
            </Link>
            <span className="hidden sm:inline text-slate-300">|</span>
            <div>
              <h1 className="text-sm font-extrabold text-slate-900 sm:text-base dark:text-white">
                {course.title}
              </h1>
              <p className="text-[11px] text-slate-500">
                {course.category_name} • Instructor: {course.instructor_name}
              </p>
            </div>
          </div>

          {/* Live Course Progress Tracker Summary */}
          {summary && (
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-3 text-xs">
                <span className="hidden md:inline text-slate-500">
                  Modules: <strong>{summary.completedModules}/{summary.totalModules}</strong>
                </span>
                <span className="text-slate-500">
                  Topics: <strong>{summary.completedLessons}/{summary.totalLessons}</strong>
                </span>
                <span className="hidden sm:inline text-slate-500">
                  PDFs Read: <strong>{summary.completedPdfs}</strong>
                </span>
                <span className="hidden md:inline text-slate-500">
                  Remaining: <strong>{summary.remainingLessons}</strong>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="h-2.5 w-28 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all duration-500"
                    style={{ width: `${summary.progressPercent}%` }}
                  />
                </div>
                <span className="text-xs font-extrabold text-blue-600 dark:text-blue-400">
                  {summary.progressPercent}%
                </span>
              </div>

              {certUid && (
                <Link
                  href={`/certificates/${certUid}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
                >
                  <Award className="h-3.5 w-3.5" />
                  <span>Certificate Ready</span>
                </Link>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="mx-auto flex max-w-[1600px] flex-col lg:flex-row">
        {/* Curriculum Sidebar */}
        {sidebarOpen && (
          <aside className="w-full shrink-0 border-b border-slate-200 bg-white lg:min-h-[calc(100vh-8rem)] lg:w-80 xl:w-96 lg:border-b-0 lg:border-r dark:border-slate-800 dark:bg-slate-900">
            <div className="p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Course Curriculum
                </h2>
                <span className="text-xs font-bold text-emerald-600">
                  {summary?.completedLessons ?? 0}/{summary?.totalLessons ?? 0} Complete
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {modules.map((mod, mIdx) => {
                  const modSummary = summary?.modules.find((ms) => ms.id === mod.id);
                  const isExp = expandedModules[mod.id] ?? true;
                  return (
                    <div
                      key={mod.id}
                      className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800"
                    >
                      <button
                        onClick={() =>
                          setExpandedModules({ ...expandedModules, [mod.id]: !isExp })
                        }
                        className="flex w-full items-center justify-between bg-slate-50 px-3.5 py-3 text-left dark:bg-slate-800/60"
                      >
                        <div className="min-w-0 flex-1 pr-2">
                          <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                            Module {mIdx + 1}: {mod.title}
                          </p>
                          <div className="mt-1.5 flex items-center gap-2">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                              <div
                                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                                style={{ width: `${modSummary?.progressPercent ?? 0}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-bold text-slate-500">
                              {modSummary?.progressPercent ?? 0}%
                            </span>
                          </div>
                        </div>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                            isExp ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {isExp && (
                        <div className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                          {mod.lessons.map((lesson, lIdx) => {
                            const isActive =
                              activeView.type === "lesson" && activeView.lessonId === lesson.id;
                            const done = lesson.progress.isCompleted;
                            return (
                              <button
                                key={lesson.id}
                                onClick={() =>
                                  setActiveView({ type: "lesson", lessonId: lesson.id })
                                }
                                className={`flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left text-xs transition ${
                                  isActive
                                    ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                                    : "text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/40"
                                }`}
                              >
                                {done ? (
                                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                                ) : (
                                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="font-semibold leading-snug">
                                    Topic {lIdx + 1}: {lesson.title}
                                  </p>
                                  <p className="mt-0.5 text-[10px] text-slate-400">
                                    PDF Study Material • {lesson.estimatedMinutes}m
                                  </p>
                                </div>
                              </button>
                            );
                          })}

                          {mod.quiz && (
                            <button
                              onClick={() =>
                                setActiveView({ type: "quiz", quizId: mod.quiz!.id })
                              }
                              className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-bold transition ${
                                activeView.type === "quiz" && activeView.quizId === mod.quiz.id
                                  ? "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300"
                                  : "text-violet-700 hover:bg-violet-50/60 dark:text-violet-300 dark:hover:bg-slate-800/50"
                              }`}
                            >
                              <span className="flex items-center gap-2">
                                <HelpCircle className="h-4 w-4" />
                                <span>{mod.quiz.title}</span>
                              </span>
                              {mod.quiz.passed ? (
                                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] text-emerald-700">
                                  {mod.quiz.bestScore}% ✓
                                </span>
                              ) : (
                                <span className="text-[10px] text-slate-400">
                                  {mod.quiz.question_count} Qs
                                </span>
                              )}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Final Assessment */}
                {finalAssessment && (
                  <button
                    onClick={() =>
                      setActiveView({ type: "quiz", quizId: finalAssessment.id })
                    }
                    className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left text-xs font-bold transition ${
                      activeView.type === "quiz" && activeView.quizId === finalAssessment.id
                        ? "border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200"
                        : "border-amber-200 bg-amber-50/50 text-amber-800 hover:bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Award className="h-4 w-4 text-amber-500" />
                      <span>Final Course Assessment</span>
                    </span>
                    {finalAssessment.passed ? (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] text-emerald-700">
                        Passed ({finalAssessment.bestScore}%)
                      </span>
                    ) : (
                      <span className="text-[10px]">Pass {finalAssessment.passing_score}%</span>
                    )}
                  </button>
                )}
              </div>
            </div>
          </aside>
        )}

        {/* Main Workspace Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-4xl space-y-6">
            {/* Certificate Celebration Banner */}
            {certUid && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-blue-600 p-5 text-white shadow-md">
                <div className="flex items-center gap-3">
                  <Sparkles className="h-7 w-7 text-amber-300" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-100">
                      Course Completed — Certificate Generated
                    </p>
                    <p className="text-sm font-bold">
                      Your verified Certificate ({certUid}) is ready to view, download as PDF, and
                      share!
                    </p>
                  </div>
                </div>
                <Link
                  href={`/certificates/${certUid}`}
                  className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-emerald-700 shadow hover:bg-emerald-50"
                >
                  Open Certificate
                </Link>
              </div>
            )}

            {activeView.type === "quiz" ? (
              <QuizRunner quizId={activeView.quizId} onSubmitted={handleQuizSubmitted} />
            ) : activeLesson ? (
              <>
                {/* Topic Header + Objectives + Notes */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                        Topic Study Material
                      </span>
                      <h2 className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                        {activeLesson.title}
                      </h2>
                    </div>
                    {activeLesson.progress.isCompleted && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <CheckCircle2 className="h-4 w-4" />
                        Completed
                      </span>
                    )}
                  </div>

                  <div className="mt-5 grid gap-4 md:grid-cols-2">
                    <div className="rounded-xl bg-blue-50/70 p-4 dark:bg-blue-950/30">
                      <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                        <BookOpen className="h-3.5 w-3.5" /> Learning Objectives
                      </h3>
                      <ul className="mt-2.5 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                        {activeLesson.learningObjectives.map((obj, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                            <span>{obj}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl bg-violet-50/70 p-4 dark:bg-violet-950/30">
                      <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                        <Lightbulb className="h-3.5 w-3.5" /> Important Notes
                      </h3>
                      <p className="mt-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                        {activeLesson.importantNotes}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Integrated PDF Study Viewer */}
                {activeLesson.pdfs.length > 0 ? (
                  activeLesson.pdfs.map((pdf) => (
                    <PdfStudyViewer
                      key={pdf.id}
                      lessonId={activeLesson.id}
                      pdfTitle={pdf.title}
                      fileUrl={pdf.file_url}
                      totalPagesExpected={pdf.total_pages}
                      requiredPages={pdf.required_pages}
                      minReadSeconds={pdf.min_read_seconds}
                      initialPagesViewed={activeLesson.progress.pagesViewed}
                      initialReadSeconds={activeLesson.progress.activeReadSeconds}
                      isCompleted={activeLesson.progress.isCompleted}
                      completedVia={activeLesson.progress.completedVia}
                      onProgressUpdate={handleProgressUpdate}
                    />
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
                    No PDF attached to this topic yet.
                  </div>
                )}

                {/* Related Articles & Additional Reading */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-violet-600" />
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      Related Reading Articles &amp; External Resources
                    </h3>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Reinforce your PDF study with companion guides and reference concepts.
                  </p>

                  <div className="mt-4 space-y-3">
                    {activeLesson.articles.map((art) => {
                      const expanded = openArticleId === art.id;
                      return (
                        <div
                          key={art.id}
                          className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                                {art.source_name} • {art.read_minutes} min read
                              </span>
                              <h4 className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                                {art.title}
                              </h4>
                              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                                {art.summary}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => setOpenArticleId(expanded ? null : art.id)}
                                className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                              >
                                {expanded ? "Hide Article" : "Read Article"}
                              </button>
                              {art.external_url && (
                                <a
                                  href={art.external_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 dark:border-slate-700 dark:text-blue-400"
                                >
                                  <span>External</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          </div>
                          {expanded && (
                            <div className="mt-3 border-t border-slate-100 pt-3 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:text-slate-300">
                              {art.content}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Prev / Next Topic Navigation */}
                <div className="flex items-center justify-between gap-4">
                  <button
                    onClick={() => {
                      if (activeLessonIndex > 0) {
                        setActiveView({
                          type: "lesson",
                          lessonId: flatLessons[activeLessonIndex - 1].id,
                        });
                      }
                    }}
                    disabled={activeLessonIndex <= 0}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Previous Topic</span>
                  </button>

                  <button
                    onClick={() => {
                      if (activeLessonIndex < flatLessons.length - 1) {
                        setActiveView({
                          type: "lesson",
                          lessonId: flatLessons[activeLessonIndex + 1].id,
                        });
                      }
                    }}
                    disabled={activeLessonIndex >= flatLessons.length - 1}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-40"
                  >
                    <span>Next Topic</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Student Discussion Section */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <h3 className="flex items-center gap-2 text-lg font-extrabold text-slate-900 dark:text-white">
                    <MessageSquare className="h-5 w-5 text-blue-600" />
                    <span>Course &amp; Topic Discussion</span>
                  </h3>

                  <form onSubmit={postDiscussion} className="mt-4 flex gap-2">
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Ask a question or share a study tip with classmates..."
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                    />
                    <button
                      type="submit"
                      disabled={postingComment}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
                    >
                      <Send className="h-4 w-4" />
                      <span>Post</span>
                    </button>
                  </form>

                  <div className="mt-5 space-y-3">
                    {discussions.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No discussions yet. Start the conversation!
                      </p>
                    ) : (
                      discussions.map((d) => (
                        <div
                          key={d.id}
                          className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-900 dark:text-white">
                              {d.user_name}{" "}
                              {d.user_role === "teacher" && (
                                <span className="ml-1 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] text-violet-700">
                                  Instructor
                                </span>
                              )}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {new Date(d.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300">
                            {d.content}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </main>
      </div>
    </div>
  );
}
