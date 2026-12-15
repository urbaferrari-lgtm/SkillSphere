import Link from "next/link";
import { Award, BookOpen, FileText, HelpCircle, Mail } from "lucide-react";

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-14 sm:px-6 lg:px-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
          Support Center
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900 dark:text-white">
          Help &amp; Support
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Guides on PDF reading tracking, quizzes, teacher uploads, and certificate verification.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {[
          {
            icon: FileText,
            title: "PDF Reading Completion",
            desc: "Open any topic PDF in the Learning Portal, navigate through every page, and spend at least 10 seconds reading. The green checkmark triggers automatically!",
          },
          {
            icon: HelpCircle,
            title: "Module Quizzes & Final Exam",
            desc: "Score at least 70% (or your instructor's passing threshold) on the Final Assessment. You can review explanations and retake quizzes anytime.",
          },
          {
            icon: Award,
            title: "Automatic Certificates",
            desc: "Once 100% of topics are complete and the Final Assessment is passed, your certificate appears on your Dashboard and can be downloaded as a PDF.",
          },
          {
            icon: BookOpen,
            title: "Teacher Course Publishing",
            desc: "Teachers can create courses, upload real PDFs, add articles, and build quizzes in Teacher Studio. Admins approve pending courses in Admin Panel.",
          },
        ].map((card, i) => (
          <div
            key={i}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <card.icon className="h-6 w-6 text-blue-600" />
            <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-white">{card.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {card.desc}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <Mail className="h-6 w-6 text-blue-600" />
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              Need direct assistance?
            </p>
            <p className="text-xs text-slate-500">Email us at support@skillsphere.org</p>
          </div>
        </div>
        <Link
          href="/verify"
          className="rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
        >
          Verify a Certificate
        </Link>
      </div>
    </div>
  );
}
