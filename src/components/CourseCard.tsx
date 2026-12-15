"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, BookOpen, Clock, Star, Users } from "lucide-react";
import { useAuth } from "./Providers";

export interface CourseCardItem {
  id: number;
  title: string;
  slug: string;
  short_description: string;
  thumbnail_url: string;
  difficulty: string;
  duration_hours: number;
  category_name: string;
  category_color?: string;
  instructor_name: string;
  lesson_count: number;
  enrollment_count?: number;
  avg_rating: number;
  review_count?: number;
  is_enrolled?: boolean;
  is_bookmarked?: boolean;
}

export function CourseCard({
  course,
  onBookmarkToggle,
}: {
  course: CourseCardItem;
  onBookmarkToggle?: (slug: string, bookmarked: boolean) => void;
}) {
  const { user } = useAuth();
  const router = useRouter();
  const [enrolling, setEnrolling] = useState(false);
  const [enrolled, setEnrolled] = useState(Boolean(course.is_enrolled));
  const [bookmarked, setBookmarked] = useState(Boolean(course.is_bookmarked));

  const handleEnroll = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) {
      router.push(`/login?next=/courses/${course.slug}`);
      return;
    }
    if (enrolled) {
      router.push(`/learn/${course.slug}`);
      return;
    }
    setEnrolling(true);
    try {
      const res = await fetch(`/api/courses/${course.slug}/enroll`, { method: "POST" });
      if (res.ok) {
        setEnrolled(true);
        router.push(`/learn/${course.slug}`);
      }
    } finally {
      setEnrolling(false);
    }
  };

  const handleBookmark = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    const res = await fetch(`/api/courses/${course.slug}/bookmark`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setBookmarked(data.bookmarked);
      onBookmarkToggle?.(course.slug, data.bookmarked);
    }
  };

  const levelColor =
    course.difficulty === "Beginner"
      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
      : course.difficulty === "Intermediate"
      ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
      : "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300";

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900">
      <Link href={`/courses/${course.slug}`} className="relative block aspect-[16/9] overflow-hidden bg-slate-100 dark:bg-slate-800">
        <img
          src={course.thumbnail_url}
          alt={course.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span className="absolute left-3 top-3 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white shadow">
          FREE
        </span>
        <button
          onClick={handleBookmark}
          aria-label="Bookmark course"
          className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition ${
            bookmarked
              ? "bg-blue-600 text-white"
              : "bg-slate-900/50 text-white hover:bg-slate-900/75"
          }`}
        >
          <Bookmark className="h-4 w-4" fill={bookmarked ? "currentColor" : "none"} />
        </button>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs font-semibold text-blue-600 dark:text-blue-400">
            {course.category_name}
          </span>
          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${levelColor}`}>
            {course.difficulty}
          </span>
        </div>

        <Link href={`/courses/${course.slug}`} className="mt-2">
          <h3 className="line-clamp-2 text-lg font-bold leading-snug text-slate-900 transition group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
            {course.title}
          </h3>
        </Link>

        <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-600 dark:text-slate-400">
          {course.short_description}
        </p>

        <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="truncate font-medium text-slate-700 dark:text-slate-300">
            By {course.instructor_name}
          </span>
          <div className="flex items-center gap-1 font-bold text-amber-500">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span>{course.avg_rating || 4.9}</span>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {course.duration_hours}h
          </span>
          <span className="flex items-center gap-1">
            <BookOpen className="h-3.5 w-3.5" />
            {course.lesson_count} lessons
          </span>
          {typeof course.enrollment_count === "number" && (
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {course.enrollment_count}
            </span>
          )}
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button
            onClick={handleEnroll}
            disabled={enrolling}
            className={`flex-1 rounded-xl py-2.5 text-center text-sm font-semibold transition ${
              enrolled
                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                : "bg-gradient-to-r from-blue-600 to-violet-600 text-white hover:opacity-95"
            }`}
          >
            {enrolling ? "Enrolling..." : enrolled ? "Continue Learning" : "Enroll Now — Free"}
          </button>
          <Link
            href={`/courses/${course.slug}`}
            className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Details
          </Link>
        </div>
      </div>
    </div>
  );
}
