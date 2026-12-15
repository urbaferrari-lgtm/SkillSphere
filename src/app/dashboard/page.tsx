"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  Award,
  Bookmark,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  PlayCircle,
  Sparkles,
  TrendingUp,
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

interface DashboardData {
  stats: {
    totalEnrolled: number;
    inProgressCourses: number;
    completedCourses: number;
    overallProgress: number;
    certificatesCount: number;
    streakDays: number;
  };
  enrolledCourses: Array<{
    id: number;
    title: string;
    slug: string;
    thumbnail_url: string;
    category_name: string;
    instructor_name: string;
    difficulty: string;
    progress: {
      progressPercent: number;
      completedLessons: number;
      totalLessons: number;
      completedModules: number;
      totalModules: number;
      lastLessonTitle: string | null;
      certificateUid: string | null;
    };
  }>;
  certificates: Array<{
    id: number;
    certificate_uid: string;
    course_title: string;
    instructor_name: string;
    issued_at: string;
    category_name: string;
  }>;
  quizAttempts: Array<{
    id: number;
    quiz_title: string;
    course_title: string;
    course_slug: string;
    score_percent: number;
    correct_count: number;
    total_count: number;
    passed: number;
    attempted_at: string;
  }>;
  recentActivity: Array<{
    id: number;
    action: string;
    details: string;
    created_at: string;
  }>;
  bookmarks: Array<{
    id: number;
    title: string;
    slug: string;
    thumbnail_url: string;
    category_name: string;
    difficulty: string;
  }>;
  recentlyViewed: Array<{
    id: number;
    title: string;
    slug: string;
    category_name: string;
  }>;
  recommendedCourses: Array<{
    id: number;
    title: string;
    slug: string;
    thumbnail_url: string;
    category_name: string;
    instructor_name: string;
    difficulty: string;
    duration_hours: number;
  }>;
  streakLogs: Array<{ activity_date: string; actions_count: number }>;
}

export default function StudentDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push("/login?next=/dashboard");
      return;
    }
    fetch("/api/student/dashboard", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, [user, authLoading, router]);

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-slate-500">
        Loading your learning dashboard...
      </div>
    );
  }

  if (!data || !user) return null;

  const chartData = data.enrolledCourses.map((c) => ({
    name: c.title.length > 18 ? c.title.slice(0, 16) + "…" : c.title,
    progress: c.progress.progressPercent,
  }));

  const streakMap = new Map<string, number>();
  for (const s of data.streakLogs) streakMap.set(s.activity_date, s.actions_count);

  const last28Days = Array.from({ length: 28 }, (_, idx) => {
    const dt = new Date(Date.now() - (27 - idx) * 86400000).toISOString().slice(0, 10);
    return { date: dt, count: streakMap.get(dt) ?? 0 };
  });

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl bg-gradient-to-r from-blue-600 to-violet-700 p-7 text-white shadow-lg sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>Student Learning Dashboard</span>
          </span>
          <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">
            Welcome back, {user.full_name}!
          </h1>
          <p className="mt-1 text-sm text-blue-100">
            Track your PDF study progress, module quizzes, learning streaks, and certificates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-2xl bg-white/15 px-4 py-3 backdrop-blur">
            <Flame className="h-6 w-6 text-amber-300" />
            <div>
              <p className="text-lg font-black leading-none">{data.stats.streakDays} Days</p>
              <p className="text-[11px] text-blue-100">Learning Streak</p>
            </div>
          </div>
          <Link
            href="/courses"
            className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-700 shadow hover:bg-blue-50"
          >
            Explore Free Courses
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: "Total Enrolled",
            value: data.stats.totalEnrolled,
            icon: BookOpen,
            color: "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400",
          },
          {
            label: "In Progress",
            value: data.stats.inProgressCourses,
            icon: Clock,
            color: "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400",
          },
          {
            label: "Completed Courses",
            value: data.stats.completedCourses,
            icon: CheckCircle2,
            color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400",
          },
          {
            label: "Overall Progress",
            value: `${data.stats.overallProgress}%`,
            icon: TrendingUp,
            color: "bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400",
          },
        ].map((kpi, idx) => (
          <div
            key={idx}
            className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${kpi.color}`}>
              <kpi.icon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white">{kpi.value}</p>
              <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Continue Learning */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Continue Learning
          </h2>
          <Link href="/courses" className="text-xs font-bold text-blue-600 hover:underline">
            + Add More Free Courses
          </Link>
        </div>

        {data.enrolledCourses.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
            <BookOpen className="mx-auto h-10 w-10 text-slate-400" />
            <p className="mt-3 text-sm font-bold text-slate-800 dark:text-white">
              You have not enrolled in any courses yet.
            </p>
            <Link
              href="/courses"
              className="mt-4 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white"
            >
              Browse Free Courses
            </Link>
          </div>
        ) : (
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            {data.enrolledCourses.map((course) => (
              <div
                key={course.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex gap-4">
                  <img
                    src={course.thumbnail_url}
                    alt={course.title}
                    className="h-20 w-28 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400">
                      {course.category_name}
                    </span>
                    <h3 className="truncate text-base font-bold text-slate-900 dark:text-white">
                      {course.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      By {course.instructor_name} • {course.progress.completedLessons}/
                      {course.progress.totalLessons} topics
                    </p>
                    {course.progress.lastLessonTitle && (
                      <p className="mt-1 truncate text-[11px] text-slate-400">
                        Last studied: {course.progress.lastLessonTitle}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-slate-600 dark:text-slate-400">
                      Modules: {course.progress.completedModules}/{course.progress.totalModules}
                    </span>
                    <span className="text-blue-600">{course.progress.progressPercent}%</span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all duration-500"
                      style={{ width: `${course.progress.progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Link
                    href={`/learn/${course.slug}`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2 text-xs font-bold text-white hover:bg-blue-700"
                  >
                    <PlayCircle className="h-4 w-4" />
                    <span>
                      {course.progress.progressPercent === 100
                        ? "Review Course"
                        : "Resume Learning"}
                    </span>
                  </Link>
                  {course.progress.certificateUid && (
                    <Link
                      href={`/certificates/${course.progress.certificateUid}`}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <Award className="h-3.5 w-3.5" /> Certificate
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Progress Chart & Learning Streak Calendar */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            Course Completion Analytics
          </h3>
          <p className="text-xs text-slate-500">Completion percentage across your enrolled courses</p>
          <div className="mt-4 h-60 w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="progress" fill="#2563EB" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                Enroll in a course to see progress analytics.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
              <Calendar className="h-4 w-4 text-blue-600" />
              <span>28-Day Streak Calendar</span>
            </h3>
            <span className="text-xs font-bold text-amber-600">{data.stats.streakDays}d active</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">Daily PDF readings, quizzes &amp; study sessions</p>
          <div className="mt-5 grid grid-cols-7 gap-2">
            {last28Days.map((d) => (
              <div
                key={d.date}
                title={`${d.date}: ${d.count} activities`}
                className={`flex h-9 items-center justify-center rounded-lg text-[10px] font-bold ${
                  d.count >= 3
                    ? "bg-emerald-600 text-white"
                    : d.count >= 1
                    ? "bg-emerald-200 text-emerald-900 dark:bg-emerald-800 dark:text-emerald-100"
                    : "bg-slate-100 text-slate-400 dark:bg-slate-800"
                }`}
              >
                {d.date.slice(8)}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Earned Certificates & Quiz Attempts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <Award className="h-5 w-5 text-amber-500" />
            <span>Earned Certificates ({data.certificates.length})</span>
          </h3>
          <div className="mt-4 space-y-3">
            {data.certificates.length === 0 ? (
              <p className="text-xs text-slate-500">
                Complete all course lessons and pass the Final Assessment to automatically unlock
                your certificate!
              </p>
            ) : (
              data.certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-900/40 dark:bg-amber-950/20"
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {cert.course_title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    ID: <span className="font-mono font-bold">{cert.certificate_uid}</span> •{" "}
                    {new Date(cert.issued_at).toLocaleDateString()}
                  </p>
                  <Link
                    href={`/certificates/${cert.certificate_uid}`}
                    className="mt-3 inline-block rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
                  >
                    View &amp; Download PDF
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            Recent Quiz Attempts &amp; Scores
          </h3>
          <div className="mt-4 overflow-x-auto">
            {data.quizAttempts.length === 0 ? (
              <p className="text-xs text-slate-500">No quiz attempts recorded yet.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                    <th className="pb-2">Quiz</th>
                    <th className="pb-2">Course</th>
                    <th className="pb-2">Score</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.quizAttempts.map((qa) => (
                    <tr key={qa.id}>
                      <td className="py-2.5 font-semibold text-slate-800 dark:text-slate-200">
                        {qa.quiz_title}
                      </td>
                      <td className="py-2.5 text-slate-500">{qa.course_title}</td>
                      <td className="py-2.5 font-bold">
                        {qa.score_percent}% ({qa.correct_count}/{qa.total_count})
                      </td>
                      <td className="py-2.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            qa.passed
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {qa.passed ? "PASSED" : "RETRY"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Bookmarks, Recent Activity & Recommended */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <Bookmark className="h-4 w-4 text-blue-600" />
            <span>Bookmarked Courses</span>
          </h3>
          <div className="mt-4 space-y-2.5">
            {data.bookmarks.length === 0 ? (
              <p className="text-xs text-slate-500">Bookmark courses you plan to take next.</p>
            ) : (
              data.bookmarks.map((b) => (
                <Link
                  key={b.id}
                  href={`/courses/${b.slug}`}
                  className="block rounded-xl border border-slate-100 p-3 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60"
                >
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{b.title}</p>
                  <p className="text-[11px] text-slate-500">
                    {b.category_name} • {b.difficulty}
                  </p>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <Activity className="h-4 w-4 text-emerald-600" />
            <span>Recent Learning Activity</span>
          </h3>
          <div className="mt-4 space-y-2.5">
            {data.recentActivity.length === 0 ? (
              <p className="text-xs text-slate-500">Start reading a PDF to log activity.</p>
            ) : (
              data.recentActivity.slice(0, 6).map((act) => (
                <div key={act.id} className="border-l-2 border-blue-500 pl-3 text-xs">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">{act.details}</p>
                  <p className="text-[10px] text-slate-400">
                    {new Date(act.created_at).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            Recommended For You
          </h3>
          <div className="mt-4 space-y-2.5">
            {data.recommendedCourses.map((rc) => (
              <Link
                key={rc.id}
                href={`/courses/${rc.slug}`}
                className="block rounded-xl border border-slate-100 p-3 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60"
              >
                <p className="text-xs font-bold text-slate-900 dark:text-white">{rc.title}</p>
                <p className="text-[11px] text-slate-500">
                  {rc.category_name} • {rc.duration_hours}h • Free
                </p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
