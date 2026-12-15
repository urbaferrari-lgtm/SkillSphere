import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import { getDb } from "@/db";

export type UserRole = "student" | "teacher" | "admin";

export interface AuthUser {
  id: number;
  username: string;
  email: string;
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

const COOKIE_NAME = "skillsphere_session";
const SECRET_FILE = path.join(process.cwd(), ".auth-secret");

function getAuthSecret(): string {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 32) {
    return process.env.AUTH_SECRET;
  }
  try {
    if (fs.existsSync(SECRET_FILE)) {
      const val = fs.readFileSync(SECRET_FILE, "utf8").trim();
      if (val.length >= 32) return val;
    }
    const generated = crypto.randomBytes(48).toString("hex");
    fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.createHash("sha256").update(process.cwd() + "_skillsphere_dev").digest("hex");
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const storedBuf = Buffer.from(keyHex, "hex");
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  } catch {
    return false;
  }
}

interface SessionPayload {
  uid: number;
  role: UserRole;
  exp: number;
}

export function createSessionToken(userId: number, role: UserRole): string {
  const payload: SessionPayload = {
    uid: userId,
    role,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(payloadB64)
    .digest("base64url");
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [payloadB64, sig] = token.split(".");
  if (!payloadB64 || !sig) return null;
  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(payloadB64)
    .digest("base64url");
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed.uid || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: number, role: UserRole) {
  const token = createSessionToken(userId, role);
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, username, email, full_name, role, avatar_url, bio, headline, streak_days, last_active_date, is_active, created_at
       FROM users WHERE id = ? AND is_active = 1`
    )
    .get(payload.uid) as AuthUser | undefined;

  return row ?? null;
}

export function touchUserStreak(userId: number) {
  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);
  const user = db
    .prepare("SELECT streak_days, last_active_date FROM users WHERE id = ?")
    .get(userId) as { streak_days: number; last_active_date: string } | undefined;

  if (!user) return;

  db.prepare(
    `INSERT INTO streak_days_log (user_id, activity_date, actions_count)
     VALUES (?, ?, 1)
     ON CONFLICT(user_id, activity_date) DO UPDATE SET actions_count = actions_count + 1`
  ).run(userId, today);

  if (user.last_active_date === today) return;

  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const nextStreak = user.last_active_date === yesterday ? user.streak_days + 1 : 1;

  db.prepare("UPDATE users SET streak_days = ?, last_active_date = ? WHERE id = ?").run(
    nextStreak,
    today,
    userId
  );
}

export function logActivity(userId: number | null, action: string, details = "") {
  const db = getDb();
  db.prepare("INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)").run(
    userId,
    action,
    details
  );
}

export function createNotification(
  userId: number,
  title: string,
  message: string,
  type: "info" | "success" | "warning" | "certificate" = "info",
  link = ""
) {
  const db = getDb();
  db.prepare(
    "INSERT INTO notifications (user_id, title, message, type, link) VALUES (?, ?, ?, ?, ?)"
  ).run(userId, title, message, type, link);
}
