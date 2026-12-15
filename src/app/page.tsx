"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  FileText,
  GraduationCap,
  Layers,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { CourseCard, CourseCardItem } from "@/components/CourseCard";
import { useAuth } from "@/components/Providers";

interface HomeData {
  stats: {
    students: number;
    courses: number;
    instructors: number;
    certificates: number;
    lessons: number;
    enrollments: number;
  };
  featuredCourses: CourseCardItem[];
  popularCategories: Array<{
    id: number;
    name: string;
    slug: string;
    description: string;
    color: string;
    course_count: number;
  }>;
  testimonials: Array<{
    id: number;
    rating: number;
    comment: string;
    student_name: string;
    student_headline: string;
    course_title: string;
    course_slug: string;
  }>;
}

const FAQS = [
  {
    q: "Is SkillSphere really 100% free?",
    a: "Yes! Every course, integrated PDF study guide, reading article, module quiz, final assessment, and verified Certificate of Completion on SkillSphere is completely free with zero hidden paywalls.",
  },
  {
    q: "How does the Automatic PDF Reading Completion System work?",
    a: "When you open a topic's PDF inside the SkillSphere Learning Portal, the viewer tracks which pages you read and your active reading session. Once you read through the required material, the topic automatically receives a green checkmark and updates your course progress—or you can also click Mark as Complete manually.",
  },
  {
    q: "How do I earn a verified Certificate of Completion?",
    a: "Complete all required modules and topics in an enrolled course and pass the Final Course Assessment (default 70% passing score). Your downloadable PDF certificate with a unique verification ID is generated automatically!",
  },
  {
    q: "Can teachers upload their own PDFs and create courses?",
    a: "Yes! Sign up or log in with a Teacher account to access the Teacher Studio, where you can create courses, build modules and lessons, upload real PDF study materials, add articles, configure quizzes, and track student progress.",
  },
  {
    q: "Can employers verify my SkillSphere certificate?",
    a: "Every certificate carries a unique Certificate ID (e.g., SS-2026-DEMO01). Anyone can visit the public Verify Certificate page and enter the ID to confirm its authenticity.",
  },
];

export default function HomePage() {
  const { user } = useAuth();
  const [data, setData] = useState<HomeData | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    fetch("/api/home")
      .then((r) => r.json())
      .then((d) => setData(d))
      .catch(() => {});
  }, []);

  const stats = data?.stats ?? {
    students: 2,
    courses: 20,
    instructors: 2,
    certificates: 1,
    lessons: 70,
    enrollments: 3,
  };

  return (
    <div className="overflow-x-hidden">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-br from-slate-50 via-blue-50/60 to-violet-50/70 py-16 sm:py-24 dark:border-slate-800 dark:from-slate-950 dark:via-blue-950/20 dark:to-violet-950/20">
        <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-violet-500/10 blur-3xl" />

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-3.5 py-1.5 text-xs font-bold text-blue-700 shadow-sm backdrop-blur dark:border-blue-800 dark:bg-slate-900/80 dark:text-blue-300">
              <Sparkles className="h-3.5 w-3.5 text-violet-600" />
              <span>SkillSphere • Learn Today. Build Tomorrow. • 100% Free</span>
            </div>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
              Unlock Your Potential with{" "}
              <span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                Free Online Learning.
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-600 dark:text-slate-300">
              Master in-demand technology, engineering, business, and competitive exam skills with
              structured curricula, integrated PDF study guides, automatic reading tracking,
              interactive quizzes, and verified certificates—completely free forever.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href={user ? "/dashboard" : "/signup"}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-7 py-3.5 text-base font-bold text-white shadow-lg shadow-blue-600/25 transition hover:-translate-y-0.5 hover:opacity-95"
              >
                <span>{user ? "Go to Dashboard" : "Get Started Free"}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-7 py-3.5 text-base font-bold text-slate-800 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <BookOpen className="h-4 w-4 text-blue-600" />
                <span>Explore Courses</span>
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> 20+ Free Categories
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Built-in PDF Reader
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Auto Certificates
              </span>
            </div>
          </div>

          {/* Hero Interactive EdTech Preview Card */}
          <div className="lg:col-span-5">
            <div className="animate-float-slow relative rounded-3xl border border-slate-200/90 bg-white p-6 shadow-2xl shadow-blue-900/10 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      Full Stack Web Development
                    </p>
                    <p className="text-xs text-slate-500">5 Modules • 20 Topics • PDF + Quizzes</p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  100% FREE
                </span>
              </div>

              <div className="mt-5 space-y-3">
                {[
                  { label: "Module 1: Introduction to Web Development", pct: 100, done: true },
                  { label: "Module 2: CSS and Responsive Design", pct: 100, done: true },
                  { label: "Module 3: JavaScript & DOM Projects", pct: 50, done: false },
                ].map((m, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/50"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200">
                        <CheckCircle2
                          className={`h-4 w-4 ${m.done ? "text-emerald-600" : "text-blue-500"}`}
                        />
                        {m.label}
                      </span>
                      <span className={m.done ? "text-emerald-600" : "text-blue-600"}>{m.pct}%</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                      <div
                        className={`h-full rounded-full ${
                          m.done ? "bg-emerald-500" : "bg-gradient-to-r from-blue-600 to-violet-600"
                        }`}
                        style={{ width: `${m.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between rounded-2xl bg-gradient-to-r from-blue-600 to-violet-600 p-4 text-white">
                <div className="flex items-center gap-3">
                  <Award className="h-7 w-7 text-amber-300" />
                  <div>
                    <p className="text-xs font-medium text-blue-100">Automatic Certificate</p>
                    <p className="text-sm font-bold">Verified PDF Issued on Completion</p>
                  </div>
                </div>
                <Link
                  href="/courses/full-stack-web-development"
                  className="rounded-lg bg-white/20 px-3 py-1.5 text-xs font-bold backdrop-blur hover:bg-white/30"
                >
                  Preview
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PLATFORM STATISTICS */}
      <section className="border-b border-slate-200 bg-white py-10 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 sm:grid-cols-4 sm:px-6 lg:px-8">
          {[
            { icon: Users, label: "Active Learners", value: `${stats.students.toLocaleString()}+`, color: "text-blue-600" },
            { icon: BookOpen, label: "Free Courses", value: `${stats.courses}+`, color: "text-violet-600" },
            { icon: GraduationCap, label: "Expert Instructors", value: `${stats.instructors}+`, color: "text-emerald-600" },
            { icon: Award, label: "Certificates Issued", value: `${stats.certificates}+`, color: "text-amber-500" },
          ].map((item, idx) => (
            <div
              key={idx}
              className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/60"
            >
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-sm dark:bg-slate-800 ${item.color}`}>
                <item.icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white">{item.value}</p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{item.label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* POPULAR LEARNING CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              20 Specialized Disciplines
            </span>
            <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Popular Learning Categories
            </h2>
          </div>
          <Link
            href="/categories"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 hover:underline dark:text-blue-400"
          >
            <span>View All 20 Categories</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(data?.popularCategories ?? []).map((cat) => (
            <Link
              key={cat.id}
              href={`/courses?category=${cat.slug}`}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700"
            >
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm"
                style={{ backgroundColor: cat.color || "#2563EB" }}
              >
                <Layers className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-bold text-slate-900 group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
                {cat.name}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                {cat.description}
              </p>
              <p className="mt-3 text-xs font-semibold text-blue-600 dark:text-blue-400">
                {cat.course_count} Free {cat.course_count === 1 ? "Course" : "Courses"} →
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED COURSES */}
      <section className="border-y border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                Curated Curriculum
              </span>
              <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Featured Free Courses
              </h2>
            </div>
            <Link
              href="/courses"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 hover:underline dark:text-blue-400"
            >
              <span>Browse Full Marketplace</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {(data?.featuredCourses ?? []).map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </div>
      </section>

      {/* WHY CHOOSE SKILLSPHERE */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            Built For Real Mastery
          </span>
          <h2 className="mt-1 text-3xl font-extrabold text-slate-900 dark:text-white">
            Why Choose SkillSphere?
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-slate-600 dark:text-slate-400">
            Combining structured module-by-module learning, hands-on study PDFs, and verifiable
            outcomes without charging a single rupee or dollar.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: "100% Free Forever",
              desc: "Zero subscriptions, zero locked modules, and zero paid certificate walls.",
              color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400",
            },
            {
              icon: FileText,
              title: "Integrated PDF Study System",
              desc: "Read multi-page course PDFs directly in-browser with zoom, page navigation, download, and automatic reading completion.",
              color: "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400",
            },
            {
              icon: Target,
              title: "Module Quizzes & Instant Feedback",
              desc: "Test your comprehension after every module with timers, detailed answer explanations, and retakes.",
              color: "bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400",
            },
            {
              icon: TrendingUp,
              title: "Real-Time Progress & Streaks",
              desc: "Track module percentages, completed topics, reading time, and daily study streaks across devices.",
              color: "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400",
            },
            {
              icon: Award,
              title: "Automatic Verified Certificates",
              desc: "Pass the final assessment to unlock a downloadable PDF certificate with a public verification ID.",
              color: "bg-pink-50 text-pink-600 dark:bg-pink-950/60 dark:text-pink-400",
            },
            {
              icon: Zap,
              title: "Teacher Studio & Community",
              desc: "Instructors publish courses, upload PDFs, reply to reviews, and monitor cohort analytics.",
              color: "bg-cyan-50 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400",
            },
          ].map((feat, i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
            >
              <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl ${feat.color}`}>
                <feat.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">{feat.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {feat.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-y border-slate-200 bg-gradient-to-br from-blue-600 to-violet-700 py-16 text-white dark:border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-extrabold">How SkillSphere Works</h2>
            <p className="mt-2 text-blue-100">Four simple steps from curiosity to verified certification.</p>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { step: "01", title: "Create Free Account", desc: "Sign up in seconds or try our instant Student, Teacher, or Admin demo." },
              { step: "02", title: "Enroll in Any Course", desc: "Pick from 20 categories—every course and module is 100% free." },
              { step: "03", title: "Read PDFs & Pass Quizzes", desc: "Study integrated PDF guides, explore articles, and ace module quizzes." },
              { step: "04", title: "Earn Verified Certificate", desc: "Auto-generate and download your official PDF certificate with unique ID." },
            ].map((s) => (
              <div
                key={s.step}
                className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-sm"
              >
                <span className="text-2xl font-black text-amber-300">{s.step}</span>
                <h3 className="mt-3 text-lg font-bold">{s.title}</h3>
                <p className="mt-2 text-sm text-blue-100">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* STUDENT TESTIMONIALS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
            Learner Voices
          </span>
          <h2 className="mt-1 text-3xl font-extrabold text-slate-900 dark:text-white">
            Student Testimonials & Reviews
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {(data?.testimonials ?? []).slice(0, 3).map((t) => (
            <div
              key={t.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center gap-1 text-amber-400">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-amber-400" />
                  ))}
                </div>
                <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  &ldquo;{t.comment}&rdquo;
                </p>
              </div>
              <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                <p className="text-sm font-bold text-slate-900 dark:text-white">{t.student_name}</p>
                <p className="text-xs text-slate-500">
                  {t.student_headline || "SkillSphere Student"} • {t.course_title}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ SECTION */}
      <section className="border-t border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Everything you need to know about learning and teaching on SkillSphere.
            </p>
          </div>
          <div className="mt-8 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-bold text-slate-900 dark:text-white"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-200 px-5 py-4 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-400">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
