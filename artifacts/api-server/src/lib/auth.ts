import crypto from "node:crypto";
import { db, sessionsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import type { Request, Response, NextFunction } from "express";

const ADMIN_USERNAME = process.env.ADMIN_USERNAME ?? "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "admin123";

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

export async function ensureAdminUser(): Promise<void> {
  const existing = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, ADMIN_USERNAME));
  if (existing.length === 0) {
    await db.insert(usersTable).values({
      username: ADMIN_USERNAME,
      passwordHash: hashPassword(ADMIN_PASSWORD),
      role: "admin",
    });
  }
}

export async function verifyCredentials(
  username: string,
  password: string,
): Promise<{ username: string; role: string } | null> {
  const rows = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, username));
  const user = rows[0];
  if (!user) return null;
  const hash = hashPassword(password);
  if (hash !== user.passwordHash) return null;
  return { username: user.username, role: user.role };
}

export async function createSession(username: string): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  await db.insert(sessionsTable).values({ token, username });
  return token;
}

export async function getSessionUser(
  token: string,
): Promise<{ username: string; role: string } | null> {
  const rows = await db
    .select()
    .from(sessionsTable)
    .where(eq(sessionsTable.token, token));
  const session = rows[0];
  if (!session) return null;
  const userRows = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, session.username));
  const user = userRows[0];
  if (!user) return null;
  return { username: user.username, role: user.role };
}

export interface AuthedRequest extends Request {
  user?: { username: string; role: string };
}

export async function requireAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  const token = header.slice("Bearer ".length).trim();
  const user = await getSessionUser(token);
  if (!user) {
    res.status(401).json({ error: "Invalid or expired session" });
    return;
  }
  req.user = user;
  next();
}
