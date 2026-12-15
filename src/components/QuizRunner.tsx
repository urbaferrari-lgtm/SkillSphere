"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  Clock,
  HelpCircle,
  RotateCcw,
  XCircle,
} from "lucide-react";

interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  sortOrder: number;
}

interface QuizInfo {
  id: number;
  title: string;
  is_final_assessment: number;
  passing_score: number;
  time_limit_minutes: number;
}

interface QuizResultItem {
  questionId: number;
  question: string;
  options: string[];
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

interface QuizAttemptSummary {
  totalCount: number;
  correctCount: number;
  incorrectCount: number;
  scorePercent: number;
  passingScore: number;
  passed: boolean;
  durationSeconds: number;
}

interface PastAttempt {
  id: number;
  score_percent: number;
  correct_count: number;
  total_count: number;
  passed: number;
  duration_seconds: number;
  attempted_at: string;
}

export function QuizRunner({
  quizId,
  onSubmitted,
}: {
  quizId: number;
  onSubmitted?: (payload: { summary: unknown; certificateUid: string | null }) => void;
}) {
  const [quiz, setQuiz] = useState<QuizInfo | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [pastAttempts, setPastAttempts] = useState<PastAttempt[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [timerEnabled, setTimerEnabled] = useState(true);

  const [attemptResult, setAttemptResult] = useState<QuizAttemptSummary | null>(null);
  const [detailedResults, setDetailedResults] = useState<QuizResultItem[]>([]);
  const [certificateUid, setCertificateUid] = useState<string | null>(null);

  const loadQuiz = async () => {
    setLoading(true);
    setAttemptResult(null);
    setDetailedResults([]);
    setAnswers({});
    setSecondsElapsed(0);
    try {
      const res = await fetch(`/api/quizzes/${quizId}`, { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setQuiz(d.quiz);
        setQuestions(d.questions ?? []);
        setPastAttempts(d.pastAttempts ?? []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuiz();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizId]);

  useEffect(() => {
    if (loading || attemptResult || !timerEnabled) return;
    const t = setInterval(() => setSecondsElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [loading, attemptResult, timerEnabled]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch(`/api/quizzes/${quizId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, durationSeconds: secondsElapsed }),
      });
      if (res.ok) {
        const d = await res.json();
        setAttemptResult(d.attempt);
        setDetailedResults(d.results ?? []);
        setCertificateUid(d.certificateUid ?? null);
        onSubmitted?.({ summary: d.summary, certificateUid: d.certificateUid ?? null });
        // refresh past attempts
        const refreshRes = await fetch(`/api/quizzes/${quizId}`, { cache: "no-store" });
        if (refreshRes.ok) {
          const rd = await refreshRes.json();
          setPastAttempts(rd.pastAttempts ?? []);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Loading quiz...
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Quiz not found.
      </div>
    );
  }

  const timeLimitSec = (quiz.time_limit_minutes || 15) * 60;
  const remainingSec = Math.max(0, timeLimitSec - secondsElapsed);
  const mins = String(Math.floor(remainingSec / 60)).padStart(2, "0");
  const secs = String(remainingSec % 60).padStart(2, "0");
  const letters = ["A", "B", "C", "D"];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-3 py-0.5 text-xs font-bold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
              <HelpCircle className="h-3.5 w-3.5" />
              {quiz.is_final_assessment ? "Final Course Assessment" : "Module Quiz"}
            </span>
            <span className="text-xs font-semibold text-slate-500">
              Passing Score: {quiz.passing_score}%
            </span>
          </div>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {quiz.title}
          </h2>
          <p className="text-xs text-slate-500">{questions.length} Multiple Choice Questions</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setTimerEnabled(!timerEnabled)}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
          >
            {timerEnabled ? "Timer On" : "Timer Paused"}
          </button>
          <div className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 font-mono text-sm font-bold text-white dark:bg-slate-800">
            <Clock className="h-4 w-4 text-blue-400" />
            <span>
              {mins}:{secs}
            </span>
          </div>
        </div>
      </div>

      {/* Results Summary */}
      {attemptResult && (
        <div
          className={`rounded-2xl border p-6 shadow-sm ${
            attemptResult.passed
              ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-950/30"
              : "border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/30"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {attemptResult.passed ? (
                <CheckCircle2 className="h-10 w-10 text-emerald-600" />
              ) : (
                <XCircle className="h-10 w-10 text-red-600" />
              )}
              <div>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  {attemptResult.passed ? "Assessment Passed!" : "Keep Practicing — Try Again"}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Score: <strong>{attemptResult.scorePercent}%</strong> (Required:{" "}
                  {attemptResult.passingScore}%)
                </p>
              </div>
            </div>

            <button
              onClick={loadQuiz}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-800 shadow-sm hover:bg-slate-50 dark:bg-slate-800 dark:text-white"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Retake Quiz</span>
            </button>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-white/80 p-3 text-center dark:bg-slate-900/80">
              <p className="text-xs text-slate-500">Total Questions</p>
              <p className="text-lg font-extrabold text-slate-900 dark:text-white">
                {attemptResult.totalCount}
              </p>
            </div>
            <div className="rounded-xl bg-white/80 p-3 text-center dark:bg-slate-900/80">
              <p className="text-xs text-slate-500">Correct</p>
              <p className="text-lg font-extrabold text-emerald-600">{attemptResult.correctCount}</p>
            </div>
            <div className="rounded-xl bg-white/80 p-3 text-center dark:bg-slate-900/80">
              <p className="text-xs text-slate-500">Incorrect</p>
              <p className="text-lg font-extrabold text-red-600">{attemptResult.incorrectCount}</p>
            </div>
            <div className="rounded-xl bg-white/80 p-3 text-center dark:bg-slate-900/80">
              <p className="text-xs text-slate-500">Status</p>
              <p
                className={`text-lg font-extrabold ${
                  attemptResult.passed ? "text-emerald-600" : "text-red-600"
                }`}
              >
                {attemptResult.passed ? "PASS" : "FAIL"}
              </p>
            </div>
          </div>

          {certificateUid && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 p-4 text-white">
              <div className="flex items-center gap-3">
                <Award className="h-8 w-8 text-amber-300" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-200">
                    Certificate Unlocked!
                  </p>
                  <p className="text-sm font-bold">
                    Official Certificate ID: {certificateUid}
                  </p>
                </div>
              </div>
              <Link
                href={`/certificates/${certificateUid}`}
                className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-blue-700 shadow"
              >
                View &amp; Download Certificate
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Questions Form or Reviewed Answers */}
      {!attemptResult ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          {questions.map((q, idx) => (
            <div
              key={q.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                <span className="mr-2 text-blue-600">Q{idx + 1}.</span>
                {q.question}
              </p>
              <div className="mt-4 grid gap-2.5">
                {q.options.map((opt, optIdx) => {
                  const selected = answers[String(q.id)] === optIdx;
                  return (
                    <label
                      key={optIdx}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm transition ${
                        selected
                          ? "border-blue-600 bg-blue-50 font-semibold text-blue-900 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-200"
                          : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q_${q.id}`}
                        checked={selected}
                        onChange={() => setAnswers({ ...answers, [String(q.id)]: optIdx })}
                        className="sr-only"
                      />
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                          selected
                            ? "bg-blue-600 text-white"
                            : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {letters[optIdx]}
                      </span>
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-8 py-3 text-sm font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-50"
            >
              {submitting ? "Grading Assessment..." : "Submit Quiz"}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          {detailedResults.map((res, idx) => (
            <div
              key={res.questionId}
              className={`rounded-2xl border bg-white p-6 shadow-sm dark:bg-slate-900 ${
                res.isCorrect
                  ? "border-emerald-200 dark:border-emerald-900/50"
                  : "border-red-200 dark:border-red-900/50"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  Q{idx + 1}. {res.question}
                </p>
                {res.isCorrect ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700">
                    <XCircle className="h-3.5 w-3.5" /> Incorrect
                  </span>
                )}
              </div>

              <div className="mt-3 space-y-2">
                {res.options.map((opt, optIdx) => {
                  const isCorrectOpt = optIdx === res.correctIndex;
                  const isUserPick = optIdx === res.selectedIndex;
                  return (
                    <div
                      key={optIdx}
                      className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm ${
                        isCorrectOpt
                          ? "border-emerald-500 bg-emerald-50 font-semibold text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                          : isUserPick
                          ? "border-red-400 bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-200"
                          : "border-slate-100 text-slate-600 dark:border-slate-800 dark:text-slate-400"
                      }`}
                    >
                      <span className="font-bold">{letters[optIdx]}.</span>
                      <span>{opt}</span>
                    </div>
                  );
                })}
              </div>

              {res.explanation && (
                <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                  <strong>Explanation:</strong> {res.explanation}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Past Attempts */}
      {pastAttempts.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Previous Attempts
          </h3>
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {pastAttempts.map((a) => (
              <div key={a.id} className="flex items-center justify-between py-2.5 text-xs">
                <span className="text-slate-600 dark:text-slate-400">
                  {new Date(a.attempted_at).toLocaleString()}
                </span>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {a.correct_count}/{a.total_count} ({a.score_percent}%)
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-bold ${
                      a.passed ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                    }`}
                  >
                    {a.passed ? "Passed" : "Failed"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
