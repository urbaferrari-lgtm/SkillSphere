import Link from "next/link";
import { Award, BookOpen, GraduationCap, ShieldCheck, Users } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 py-14 sm:px-6 lg:px-8">
      <div className="rounded-3xl bg-gradient-to-br from-blue-600 to-violet-700 p-10 text-white shadow-xl">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold">
          <GraduationCap className="h-4 w-4" />
          <span>SkillSphere • Learn Today. Build Tomorrow.</span>
        </div>
        <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">
          Making Structured, High-Quality Education 100% Free for Everyone
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-blue-100">
          SkillSphere combines organized module-by-module courses, integrated PDF study guides with
          automatic reading verification, curated articles, instant-feedback quizzes, and verified
          certificates—without subscriptions or paywalls.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {[
          {
            icon: ShieldCheck,
            title: "Our Mission",
            desc: "Remove financial barriers to technical, engineering, business, and competitive exam preparation by providing complete curricula openly.",
          },
          {
            icon: BookOpen,
            title: "Organized Study Experience",
            desc: "Every course breaks down into clear modules and topics with objectives, study notes, in-browser PDFs, and companion articles.",
          },
          {
            icon: Award,
            title: "Merit-Based Certificates",
            desc: "Certificates are automatically issued only after genuine topic reading completion and passing the final assessment.",
          },
          {
            icon: Users,
            title: "Educator-Driven Growth",
            desc: "Teachers worldwide can publish courses, upload PDF guides, build quizzes, and mentor learners through topic discussions.",
          },
        ].map((item, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <item.icon className="h-7 w-7 text-blue-600" />
            <h2 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">
              {item.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {item.desc}
            </p>
          </div>
        ))}
      </div>

      <div className="text-center">
        <Link
          href="/courses"
          className="inline-block rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-8 py-3.5 text-sm font-bold text-white shadow-md"
        >
          Explore All 20 Free Categories
        </Link>
      </div>
    </div>
  );
}
