import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed";

export async function POST(req: NextRequest) {
  try {
    ensureSeeded();
    const body = await req.json();
    const email = String(body.email ?? "").trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: "Email address is required." }, { status: 400 });
    }

    const db = getDb();
    const user = db.prepare("SELECT id, email FROM users WHERE email = ?").get(email) as
      | { id: number; email: string }
      | undefined;

    if (!user) {
      return NextResponse.json(
        { error: "No account found with that email address." },
        { status: 404 }
      );
    }

    const token = crypto.randomBytes(16).toString("hex").toUpperCase();
    const expiresAt = new Date(Date.now() + 1000 * 60 * 30).toISOString();

    db.prepare(
      "INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES (?, ?, ?)"
    ).run(user.id, token, expiresAt);

    return NextResponse.json({
      ok: true,
      message: "Password reset token generated (valid for 30 minutes).",
      resetToken: token,
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json({ error: "Failed to process request." }, { status: 500 });
  }
}
