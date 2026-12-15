import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const fullName = String(body.fullName ?? user.full_name).trim();
    const bio = String(body.bio ?? user.bio).trim();
    const headline = String(body.headline ?? user.headline).trim();
    const avatarUrl = String(body.avatarUrl ?? user.avatar_url).trim();

    if (!fullName) {
      return NextResponse.json({ error: "Full name is required." }, { status: 400 });
    }

    const db = getDb();
    db.prepare(
      "UPDATE users SET full_name = ?, bio = ?, headline = ?, avatar_url = ? WHERE id = ?"
    ).run(fullName, bio, headline, avatarUrl, user.id);

    if (body.newPassword) {
      const currentPassword = String(body.currentPassword ?? "");
      const newPassword = String(body.newPassword ?? "");
      if (newPassword.length < 6) {
        return NextResponse.json(
          { error: "New password must be at least 6 characters." },
          { status: 400 }
        );
      }
      const row = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(user.id) as {
        password_hash: string;
      };
      if (!verifyPassword(currentPassword, row.password_hash)) {
        return NextResponse.json(
          { error: "Current password is incorrect." },
          { status: 400 }
        );
      }
      db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
        hashPassword(newPassword),
        user.id
      );
    }

    const updated = db
      .prepare(
        "SELECT id, username, email, full_name, role, avatar_url, bio, headline, streak_days, last_active_date, created_at FROM users WHERE id = ?"
      )
      .get(user.id);

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("Profile update error:", err);
    return NextResponse.json({ error: "Failed to update profile." }, { status: 500 });
  }
}
