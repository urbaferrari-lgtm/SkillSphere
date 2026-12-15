"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, BookOpen, CheckCircle2, Flame, Save, User as UserIcon } from "lucide-react";
import { useAuth } from "@/components/Providers";

export default function ProfilePage() {
  const { user, loading: authLoading, refreshAuth } = useAuth();
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [dashSummary, setDashSummary] = useState<{
    enrolledCount: number;
    certCount: number;
  }>({ enrolledCount: 0, certCount: 0 });

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push("/login?next=/profile");
      return;
    }
    setFullName(user.full_name);
    setHeadline(user.headline || "");
    setBio(user.bio || "");

    fetch("/api/student/dashboard", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setDashSummary({
            enrolledCount: d.stats?.totalEnrolled ?? 0,
            certCount: d.stats?.certificatesCount ?? 0,
          });
        }
      });
  }, [user, authLoading, router]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    const res = await fetch("/api/auth/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName,
        headline,
        bio,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      setErr(d.error || "Update failed.");
      return;
    }
    setMsg("Profile updated successfully!");
    setCurrentPassword("");
    setNewPassword("");
    refreshAuth();
  };

  if (authLoading || !user) return null;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-2xl font-black text-white">
            {user.full_name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {user.full_name}
            </h1>
            <p className="text-sm text-slate-500">
              @{user.username} • {user.email} • <span className="capitalize font-semibold">{user.role}</span>
            </p>
          </div>
        </div>

        <div className="flex gap-3 text-xs font-bold">
          <div className="flex items-center gap-1.5 rounded-xl bg-blue-50 px-3 py-2 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
            <BookOpen className="h-4 w-4" />
            <span>{dashSummary.enrolledCount} Enrolled</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            <Award className="h-4 w-4" />
            <span>{dashSummary.certCount} Certificates</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <Flame className="h-4 w-4" />
            <span>{user.streak_days}d Streak</span>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900 dark:text-white">
          <UserIcon className="h-5 w-5 text-blue-600" />
          <span>Profile &amp; Account Settings</span>
        </h2>

        {msg && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" /> {msg}
          </div>
        )}
        {err && (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-xs font-bold text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {err}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
              Full Name (appears on Certificates)
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
              Headline
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Computer Science Student"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">Bio</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>

        <hr className="border-slate-100 dark:border-slate-800" />
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Change Password (Optional)
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
              New Password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <Link href="/dashboard" className="text-xs font-bold text-blue-600 hover:underline">
            ← Back to Dashboard
          </Link>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            <Save className="h-4 w-4" />
            <span>Save Changes</span>
          </button>
        </div>
      </form>
    </div>
  );
}
