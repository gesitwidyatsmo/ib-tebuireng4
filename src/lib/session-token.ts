import { SignJWT, jwtVerify } from "jose";
import type { UserRole } from "./roles";

export const SESSION_COOKIE_NAME = "ib_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload {
  id: string;
  username: string;
  namaLengkap: string;
  role: UserRole;
  userType: "staff" | "santri";
  idSiswa?: number;
  foto?: string;
}

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET is not configured properly");
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.id !== "string" ||
      typeof payload.username !== "string" ||
      typeof payload.namaLengkap !== "string" ||
      typeof payload.role !== "string" ||
      (payload.userType !== "staff" && payload.userType !== "santri")
    ) {
      return null;
    }
    return {
      id: payload.id,
      username: payload.username,
      namaLengkap: payload.namaLengkap,
      role: payload.role as UserRole,
      userType: payload.userType,
      idSiswa: typeof payload.idSiswa === "number" ? payload.idSiswa : undefined,
      foto: typeof payload.foto === "string" ? payload.foto : undefined,
    };
  } catch {
    return null;
  }
}
