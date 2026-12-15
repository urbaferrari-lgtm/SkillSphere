import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { hashPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const token = String(body.token ?? "").trim();
    const newPassword = String(body.newPassword ?? "");

    if (!token || newPassword.length < 6) {
      return NextResponse.json(
        { error: "Valid reset token and password (min 6 characters) are required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const row = db
      .prepare(
        "SELECT id, user_id, expires_at, used FROM password_reset_tokens WHERE token = ?"
      )
      .get(token) as
      | { id: number; user_id: number; expires_at: string; used: number }
      | undefined;

    if (!row || row.used === 1 || new Date(row.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: "Invalid or expired reset token." }, { status: 400 });
    }

    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
      hashPassword(newPassword),
      row.user_id
    );
    db.prepare("UPDATE password_reset_tokens SET used = 1 WHERE id = ?").run(row.id);

    return NextResponse.json({ ok: true, message: "Password has been reset successfully." });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json({ error: "Failed to reset password." }, { status: 500 });
  }
}
