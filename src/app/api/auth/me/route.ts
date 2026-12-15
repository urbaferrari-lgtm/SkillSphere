import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { ensureSeeded } from "@/db/seed";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  ensureSeeded();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null, unreadNotifications: 0 });
  }
  const db = getDb();
  const notifCount = db
    .prepare("SELECT COUNT(*) as cnt FROM notifications WHERE user_id = ? AND is_read = 0")
    .get(user.id) as { cnt: number };

  return NextResponse.json({
    user,
    unreadNotifications: notifCount.cnt,
  });
}
