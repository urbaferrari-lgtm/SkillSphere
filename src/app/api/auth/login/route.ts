import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed";
import {
  logActivity,
  setSessionCookie,
  touchUserStreak,
  UserRole,
  verifyPassword,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    ensureSeeded();
    const body = await req.json();
    const identifier = String(body.identifier ?? body.email ?? body.username ?? "").trim();
    const password = String(body.password ?? "");

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Username/email and password are required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const userRow = db
      .prepare(
        `SELECT id, username, email, password_hash, full_name, role, avatar_url, bio, headline, streak_days, last_active_date, is_active, created_at
         FROM users WHERE username = ? OR email = ?`
      )
      .get(identifier, identifier) as
      | {
          id: number;
          username: string;
          email: string;
          password_hash: string;
          full_name: string;
          role: UserRole;
          avatar_url: string;
          bio: string;
          headline: string;
          streak_days: number;
          last_active_date: string;
          is_active: number;
          created_at: string;
        }
      | undefined;

    if (!userRow || !verifyPassword(password, userRow.password_hash)) {
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    if (userRow.is_active !== 1) {
      return NextResponse.json(
        { error: "This account has been deactivated. Contact support." },
        { status: 403 }
      );
    }

    await setSessionCookie(userRow.id, userRow.role);
    touchUserStreak(userRow.id);
    logActivity(userRow.id, "user_login", `${userRow.username} signed in`);

    const { password_hash: _ph, ...safeUser } = userRow;
    return NextResponse.json({ user: safeUser });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
