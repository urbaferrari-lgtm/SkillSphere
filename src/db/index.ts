import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { SCHEMA_SQL } from "./schema";

const DB_PATH = path.join(process.cwd(), "skillsphere.db");

declare global {
  // eslint-disable-next-line no-var
  var __skillsphereDb: DatabaseSync | undefined;
}

function createDb(): DatabaseSync {
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA_SQL);
  return db;
}

export function getDb(): DatabaseSync {
  if (!globalThis.__skillsphereDb) {
    globalThis.__skillsphereDb = createDb();
  }
  return globalThis.__skillsphereDb;
}

export function safeJsonParse<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
