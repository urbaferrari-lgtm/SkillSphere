"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { GraduationCap, KeyRound, Lock, Mail, Sparkles, UserCheck } from "lucide-react";
import { useAuth } from "@/components/Providers";

function LoginFormInner() {
  const { refreshAuth } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const performLogin = async (idValue: string, passValue: string) => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: idValue, password: passValue }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed.");
        return;
      }
      await refreshAuth();
      if (nextPath) {
        router.push(nextPath);
      } else if (data.user.role === "admin") {
        router.push("/admin");
      } else if (data.user.role === "teacher") {
        router.push("/teacher");
      } else {
        router.push("/dashboard");
      }
    } catch {
      setError("Network error during login.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLogin(identifier, password);
  };

  const demoAccounts = [
    { label: "Demo Student", username: "student", pass: "Student@123", badge: "Aarav Sharma" },
    { label: "Demo Teacher", username: "teacher", pass: "Teacher@123", badge: "Dr. Vikram Mehta" },
    { label: "Demo Admin", username: "admin", pass: "Admin@123", badge: "Platform Admin" },
  ];

  return (
    <div className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-5xl items-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl lg:grid-cols-12 dark:border-slate-800 dark:bg-slate-900">
        {/* Left Brand Panel */}
        <div className="flex flex-col justify-between bg-gradient-to-br from-blue-600 to-violet-700 p-8 text-white lg:col-span-5">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                <GraduationCap className="h-6 w-6" />
              </div>
              <span className="text-xl font-extrabold">SkillSphere</span>
            </div>
            <h1 className="mt-8 text-3xl font-extrabold leading-tight">
              Welcome back to free, structured learning.
            </h1>
            <p className="mt-3 text-sm text-blue-100">
              Resume your PDF study guides, track your learning streak, pass module quizzes, and
              unlock verified certificates.
            </p>
          </div>

          <div className="mt-8 rounded-2xl border border-white/15 bg-white/10 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Sparkles className="h-4 w-4" />
              <span>Instant Demo Accounts</span>
            </div>
            <p className="mt-1 text-xs text-blue-100">
              Click any role below to test the Student, Teacher, or Admin experience immediately:
            </p>
            <div className="mt-3 space-y-2">
              {demoAccounts.map((d) => (
                <button
                  key={d.username}
                  type="button"
                  onClick={() => performLogin(d.username, d.pass)}
                  disabled={loading}
                  className="flex w-full items-center justify-between rounded-xl bg-white/15 px-3 py-2 text-left text-xs font-semibold transition hover:bg-white/25"
                >
                  <span className="flex items-center gap-2">
                    <UserCheck className="h-3.5 w-3.5 text-emerald-300" />
                    <span>{d.label}</span>
                  </span>
                  <span className="text-[11px] text-blue-100">{d.username} / {d.pass}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-8 sm:p-10 lg:col-span-7">
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Sign In to SkillSphere
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Use your username or email address and password.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                Username or Email
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="student or student@skillsphere.org"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                >
                  <KeyRound className="h-3 w-3" />
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition hover:opacity-95 disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
            New to SkillSphere?{" "}
            <Link href="/signup" className="font-bold text-blue-600 hover:underline dark:text-blue-400">
              Create a 100% Free Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-slate-500">Loading login...</div>}>
      <LoginFormInner />
    </Suspense>
  );
}
