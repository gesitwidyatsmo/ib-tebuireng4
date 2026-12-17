import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { siswa, users } from "@/db/schema";
import type { UserRole } from "./roles";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
} from "./session-token";

export {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
};

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function isSessionActive(session: SessionPayload): Promise<boolean> {
  if (session.userType === "staff") {
    const [row] = await db
      .select({ username: users.username })
      .from(users)
      .where(and(eq(users.username, session.username), eq(users.blokir, "N")))
      .limit(1);
    return Boolean(row);
  }
  if (!session.idSiswa) return false;
  const [student] = await db
    .select({ idSiswa: siswa.idSiswa })
    .from(siswa)
    .where(and(eq(siswa.idSiswa, session.idSiswa), eq(siswa.statusSiswa, "Aktif")))
    .limit(1);
  return Boolean(student);
}

export async function requireSession(allowedRoles?: UserRole[]): Promise<SessionPayload> {
  const session = await getSession();
  if (!session || !(await isSessionActive(session))) {
    redirect("/login");
  }
  if (allowedRoles && !allowedRoles.includes(session.role)) {
    redirect("/dashboard?error=forbidden");
  }
  return session;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

function constantTimeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Supports legacy PHP credentials (`md5` for `users`, plaintext for `siswa`)
 * as well as modern `$2a$`/`$2b$`/`$2y$` bcrypt hashes.
 */
export async function verifyPassword(
  plainInput: string,
  storedHashOrPassword: string | null | undefined,
  kind: "staff" | "santri"
): Promise<boolean> {
  if (!storedHashOrPassword) return false;

  if (
    storedHashOrPassword.startsWith("$2a$") ||
    storedHashOrPassword.startsWith("$2b$") ||
    storedHashOrPassword.startsWith("$2y$")
  ) {
    const normalized = storedHashOrPassword.startsWith("$2y$")
      ? `$2b$${storedHashOrPassword.slice(4)}`
      : storedHashOrPassword;
    return bcrypt.compare(plainInput, normalized);
  }

  if (kind === "staff") {
    const md5Hex = crypto.createHash("md5").update(plainInput).digest("hex");
    return constantTimeEquals(md5Hex, storedHashOrPassword.toLowerCase());
  }

  return constantTimeEquals(plainInput, storedHashOrPassword);
}

export function getSessionCookieOptions(maxAge = SESSION_MAX_AGE_SECONDS) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}
