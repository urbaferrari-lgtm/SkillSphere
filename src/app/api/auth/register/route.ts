import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed";
import {
  createNotification,
  hashPassword,
  logActivity,
  setSessionCookie,
  UserRole,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    ensureSeeded();
    const body = await req.json();
    const username = String(body.username ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const fullName = String(body.fullName ?? username).trim();
    const requestedRole = String(body.role ?? "student").toLowerCase();
    const role: UserRole = requestedRole === "teacher" ? "teacher" : "student";

    if (!username || username.length < 3 || !/^[a-zA-Z0-9_.-]+$/.test(username)) {
      return NextResponse.json(
        { error: "Username must be at least 3 characters (letters, numbers, _, ., -)." },
        { status: 400 }
      );
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = db
      .prepare("SELECT id FROM users WHERE username = ? OR email = ?")
      .get(username, email);
    if (existing) {
      return NextResponse.json(
        { error: "An account with this username or email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const today = new Date().toISOString().slice(0, 10);
    const res = db
      .prepare(
        `INSERT INTO users (username, email, password_hash, full_name, role, headline, streak_days, last_active_date)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?)`
      )
      .run(
        username,
        email,
        passwordHash,
        fullName || username,
        role,
        role === "teacher" ? "SkillSphere Instructor" : "SkillSphere Learner",
        today
      );

    const userId = Number(res.lastInsertRowid);
    await setSessionCookie(userId, role);

    createNotification(
      userId,
      "Welcome to SkillSphere!",
      "Your 100% free learning account is active. Explore courses and start earning certificates!",
      "success",
      role === "teacher" ? "/teacher" : "/courses"
    );
    logActivity(userId, "user_registered", `${username} registered as ${role}`);

    const user = db
      .prepare(
        "SELECT id, username, email, full_name, role, avatar_url, bio, headline, streak_days, last_active_date, created_at FROM users WHERE id = ?"
      )
      .get(userId);

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Failed to register account." }, { status: 500 });
  }
}
