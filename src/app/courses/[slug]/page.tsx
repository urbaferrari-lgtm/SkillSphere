"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Award,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileText,
  GraduationCap,
  HelpCircle,
  Layers,
  MessageSquare,
  PlayCircle,
  Star,
  Trash2,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/Providers";

interface CourseDetailResponse {
  course: {
    id: number;
    title: string;
    slug: string;
    short_description: string;
    overview: string;
    objectives: string[];
    what_you_learn: string[];
    skills: string[];
    learning_outcomes: string[];
    thumbnail_url: string;
    category_name: string;
    category_slug: string;
    instructor_id: number;
    instructor_name: string;
    instructor_bio: string;
    instructor_headline: string;
    difficulty: string;
    duration_hours: number;
    enrollment_count: number;
    avg_rating: number;
    review_count: number;
    total_modules: number;
    total_lessons: number;
  };
  curriculum: Array<{
    id: number;
    title: string;
    description: string;
    lessons: Array<{
      id: number;
      title: string;
      estimated_minutes: number;
      pdf_count: number;
      article_count: number;
    }>;
    quiz: {
      id: number;
      title: string;
      question_count: number;
      passing_score: number;
    } | null;
  }>;
  finalAssessment: {
    id: number;
    title: string;
    question_count: number;
    passing_score: number;
  } | null;
  reviews: Array<{
    id: number;
    user_id: number;
    rating: number;
    comment: string;
    teacher_reply: string;
    user_name: string;
    user_headline: string;
    created_at: string;
  }>;
  isEnrolled: boolean;
  isBookmarked: boolean;
  progress: {
    progressPercent: number;
    completedLessons: number;
    totalLessons: number;
    certificateUid: string | null;
  } | null;
  myReview: { id: number; rating: number; comment: string } | null;
}

export default function CourseDetailsPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const router = useRouter();

  const [data, setData] = useState<CourseDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [expandedMod, setExpandedMod] = useState<number | null>(null);

  // Review form state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewMsg, setReviewMsg] = useState("");
  const [replyMap, setReplyMap] = useState<Record<number, string>>({});

  const loadCourse = useCallback(async () => {
    try {
      const res = await fetch(`/api/courses/${slug}`, { cache: "no-store" });
      if (res.ok) {
        const d: CourseDetailResponse = await res.json();
        setData(d);
        if (d.curriculum.length > 0 && expandedMod === null) {
          setExpandedMod(d.curriculum[0].id);
        }
        if (d.myReview) {
          setRating(d.myReview.rating);
          setComment(d.myReview.comment);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [slug, expandedMod]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  const handleEnroll = async () => {
    if (!user) {
      router.push(`/login?next=/courses/${slug}`);
      return;
    }
    if (data?.isEnrolled) {
      router.push(`/learn/${slug}`);
      return;
    }
    setEnrolling(true);
    try {
      const res = await fetch(`/api/courses/${slug}/enroll`, { method: "POST" });
      if (res.ok) {
        router.push(`/learn/${slug}`);
      }
    } finally {
      setEnrolling(false);
    }
  };

  const handleBookmark = async () => {
    if (!user) {
      router.push(`/login?next=/courses/${slug}`);
      return;
    }
    const res = await fetch(`/api/courses/${slug}/bookmark`, { method: "POST" });
    if (res.ok) loadCourse();
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewMsg("");
    const res = await fetch(`/api/courses/${slug}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating, comment }),
    });
    const out = await res.json();
    if (!res.ok) {
      setReviewMsg(out.error || "Could not submit review.");
      return;
    }
    setReviewMsg("Review saved!");
    loadCourse();
  };

  const deleteMyReview = async () => {
    const res = await fetch(`/api/courses/${slug}/reviews`, { method: "DELETE" });
    if (res.ok) {
      setComment("");
      setRating(5);
      loadCourse();
    }
  };

  const submitTeacherReply = async (reviewId: number) => {
    const reply = (replyMap[reviewId] ?? "").trim();
    if (!reply) return;
    const res = await fetch(`/api/courses/${slug}/reviews`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewId, reply }),
    });
    if (res.ok) loadCourse();
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-slate-500">
        Loading course details...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Course not found</h1>
        <Link href="/courses" className="mt-4 inline-block text-blue-600 hover:underline">
          Browse all free courses
        </Link>
      </div>
    );
  }

  const { course, curriculum, finalAssessment, reviews, isEnrolled, isBookmarked, progress } = data;
  const canReply =
    user && (user.role === "admin" || (user.role === "teacher" && user.id === course.instructor_id));

  return (
    <div>
      {/* Course Banner */}
      <section className="border-b border-slate-200 bg-gradient-to-br from-slate-900 via-blue-950 to-violet-950 py-12 text-white dark:border-slate-800">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <Link
                href={`/courses?category=${course.category_slug}`}
                className="rounded-full bg-blue-500/20 px-3 py-1 text-blue-200 hover:bg-blue-500/30"
              >
                {course.category_name}
              </Link>
              <span className="rounded-full bg-emerald-500 px-3 py-1 font-bold text-white">
                100% FREE COURSE
              </span>
              <span className="rounded-full bg-white/10 px-3 py-1">{course.difficulty}</span>
            </div>

            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {course.title}
            </h1>
            <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-200">
              {course.short_description}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-6 text-sm text-slate-200">
              <span className="flex items-center gap-1.5 font-bold text-amber-300">
                <Star className="h-4 w-4 fill-amber-300" />
                {course.avg_rating} ({course.review_count} reviews)
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4 text-blue-300" />
                {course.enrollment_count} enrolled learners
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-blue-300" />
                {course.duration_hours} hours total
              </span>
              <span className="flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-blue-300" />
                {course.total_modules} modules • {course.total_lessons} topics
              </span>
            </div>

            <p className="mt-4 text-sm text-slate-300">
              Created by <span className="font-bold text-white">{course.instructor_name}</span> •{" "}
              {course.instructor_headline}
            </p>
          </div>

          {/* Sticky Enroll Card */}
          <div className="lg:col-span-4">
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-white text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-white">
              <img
                src={course.thumbnail_url}
                alt={course.title}
                className="aspect-[16/9] w-full object-cover"
              />
              <div className="p-6">
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-black text-emerald-600">FREE</span>
                  <span className="text-xs font-semibold text-slate-500">
                    Full lifetime access + Certificate
                  </span>
                </div>

                {isEnrolled && progress && (
                  <div className="mt-4 rounded-xl bg-blue-50 p-3 dark:bg-blue-950/50">
                    <div className="flex justify-between text-xs font-bold text-blue-700 dark:text-blue-300">
                      <span>Your Progress</span>
                      <span>{progress.progressPercent}%</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-blue-200 dark:bg-blue-900">
                      <div
                        className="h-full rounded-full bg-blue-600"
                        style={{ width: `${progress.progressPercent}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="mt-5 flex gap-2">
                  <button
                    onClick={handleEnroll}
                    disabled={enrolling}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 py-3 text-sm font-bold text-white shadow-md transition hover:opacity-95"
                  >
                    <PlayCircle className="h-4 w-4" />
                    <span>
                      {enrolling
                        ? "Enrolling..."
                        : isEnrolled
                        ? "Open Learning Portal"
                        : "Enroll in Course"}
                    </span>
                  </button>
                  <button
                    onClick={handleBookmark}
                    aria-label="Bookmark course"
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border transition ${
                      isBookmarked
                        ? "border-blue-600 bg-blue-50 text-blue-600 dark:bg-blue-950/60"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <Bookmark className="h-4 w-4" fill={isBookmarked ? "currentColor" : "none"} />
                  </button>
                </div>

                <ul className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                  <li className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-blue-600" />
                    <span>{course.total_lessons} integrated PDF study guides</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-violet-600" />
                    <span>Curated reading articles & important notes</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <HelpCircle className="h-4 w-4 text-amber-500" />
                    <span>Module quizzes + Final Assessment</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-emerald-600" />
                    <span>Auto-generated verifiable PDF certificate</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Course Content */}
      <div className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
        {/* Overview & What You Will Learn */}
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Course Overview
              </h2>
              <p className="mt-3 leading-relaxed text-slate-600 dark:text-slate-300">
                {course.overview}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                What You Will Learn
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {course.what_you_learn.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Course Objectives
                </h3>
                <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                  {course.objectives.map((obj, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Learning Outcomes
                </h3>
                <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                  {course.learning_outcomes.map((out, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-600" />
                      <span>{out}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Course Curriculum */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Course Curriculum
                </h2>
                <span className="text-xs font-semibold text-slate-500">
                  {course.total_modules} Modules • {course.total_lessons} Topics
                </span>
              </div>

              <div className="mt-5 space-y-3">
                {curriculum.map((mod, mIdx) => {
                  const isOpen = expandedMod === mod.id;
                  return (
                    <div
                      key={mod.id}
                      className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800"
                    >
                      <button
                        onClick={() => setExpandedMod(isOpen ? null : mod.id)}
                        className="flex w-full items-center justify-between bg-slate-50 px-4 py-3.5 text-left transition hover:bg-slate-100 dark:bg-slate-800/70 dark:hover:bg-slate-800"
                      >
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white">
                            Module {mIdx + 1}: {mod.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {mod.lessons.length} Topics {mod.quiz ? "• 1 Module Quiz" : ""}
                          </p>
                        </div>
                        <ChevronDown
                          className={`h-4 w-4 text-slate-500 transition-transform ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="divide-y divide-slate-100 bg-white px-4 py-2 dark:divide-slate-800 dark:bg-slate-900">
                          {mod.lessons.map((lesson, lIdx) => (
                            <div
                              key={lesson.id}
                              className="flex items-center justify-between py-2.5 text-sm"
                            >
                              <div className="flex items-center gap-2.5">
                                <FileText className="h-4 w-4 text-blue-600" />
                                <span className="font-medium text-slate-800 dark:text-slate-200">
                                  Topic {lIdx + 1}: {lesson.title}
                                </span>
                              </div>
                              <span className="text-xs text-slate-500">
                                PDF + {lesson.article_count} Articles • {lesson.estimated_minutes}m
                              </span>
                            </div>
                          ))}
                          {mod.quiz && (
                            <div className="flex items-center justify-between py-2.5 text-sm text-violet-700 dark:text-violet-300">
                              <div className="flex items-center gap-2.5 font-semibold">
                                <HelpCircle className="h-4 w-4" />
                                <span>{mod.quiz.title}</span>
                              </div>
                              <span className="text-xs font-semibold">
                                {mod.quiz.question_count} Questions • Pass {mod.quiz.passing_score}%
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {finalAssessment && (
                  <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3.5 dark:border-amber-900/40 dark:bg-amber-950/30">
                    <div className="flex items-center gap-2.5">
                      <Award className="h-5 w-5 text-amber-600" />
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {finalAssessment.title}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          Required to unlock your verified Certificate of Completion
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-amber-700 dark:text-amber-300">
                      {finalAssessment.question_count} Qs • {finalAssessment.passing_score}% Pass
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Skills & Instructor */}
          <div className="space-y-6 lg:col-span-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Skills Covered</h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {course.skills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Instructor</h3>
              <div className="mt-4 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-violet-600 text-lg font-bold text-white">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{course.instructor_name}</p>
                  <p className="text-xs text-slate-500">{course.instructor_headline}</p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {course.instructor_bio}
              </p>
            </div>
          </div>
        </div>

        {/* Course Reviews & Ratings */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Student Reviews & Ratings
              </h2>
              <p className="text-sm text-slate-500">
                Average Rating: <strong className="text-amber-500">{course.avg_rating} / 5.0</strong>{" "}
                ({course.review_count} reviews)
              </p>
            </div>
          </div>

          {/* Review Submission Form (Only Enrolled Students) */}
          {isEnrolled ? (
            <form onSubmit={submitReview} className="mt-6 rounded-2xl bg-slate-50 p-5 dark:bg-slate-800/50">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {data.myReview ? "Edit Your Course Review" : "Leave a Course Review"}
                </h3>
                {data.myReview && (
                  <button
                    type="button"
                    onClick={deleteMyReview}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete Review
                  </button>
                )}
              </div>
              <div className="mt-3 flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Rating:
                </span>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-0.5"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        star <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share what you learned, PDF study quality, and quiz experience..."
                className="mt-3 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-600">{reviewMsg}</span>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700"
                >
                  {data.myReview ? "Update Review" : "Submit Review"}
                </button>
              </div>
            </form>
          ) : (
            <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:bg-slate-800/50 dark:text-slate-400">
              Only enrolled students can submit a review for this course. Enroll free above to share
              your feedback!
            </p>
          )}

          <div className="mt-6 space-y-4">
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500">No reviews yet. Be the first to review!</p>
            ) : (
              reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-xl border border-slate-100 p-4 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {rev.user_name}
                      </p>
                      <p className="text-xs text-slate-500">{rev.user_headline || "Student"}</p>
                    </div>
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                      ))}
                    </div>
                  </div>
                  <p className="mt-2.5 text-sm text-slate-700 dark:text-slate-300">{rev.comment}</p>

                  {rev.teacher_reply && (
                    <div className="mt-3 rounded-xl border-l-4 border-blue-600 bg-blue-50/70 p-3 text-xs dark:bg-blue-950/40">
                      <p className="font-bold text-blue-700 dark:text-blue-300">
                        Instructor Response ({course.instructor_name}):
                      </p>
                      <p className="mt-1 text-slate-700 dark:text-slate-300">{rev.teacher_reply}</p>
                    </div>
                  )}

                  {canReply && !rev.teacher_reply && (
                    <div className="mt-3 flex gap-2">
                      <input
                        type="text"
                        value={replyMap[rev.id] ?? ""}
                        onChange={(e) => setReplyMap({ ...replyMap, [rev.id]: e.target.value })}
                        placeholder="Write an instructor response..."
                        className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                      <button
                        onClick={() => submitTeacherReply(rev.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <MessageSquare className="h-3 w-3" /> Reply
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
