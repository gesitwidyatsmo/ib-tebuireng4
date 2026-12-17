import { NextResponse } from "next/server";
import { getSession, isSessionActive, type SessionPayload } from "@/lib/auth";
import type { UserRole } from "@/lib/roles";

export async function requireApiSession(
  allowedRoles?: UserRole[]
): Promise<{ session: SessionPayload } | { error: NextResponse }> {
  const session = await getSession();
  if (!session || !(await isSessionActive(session))) {
    return {
      error: NextResponse.json(
        { ok: false, message: "Sesi berakhir atau akun tidak aktif. Silakan login kembali." },
        { status: 401 }
      ),
    };
  }
  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return {
      error: NextResponse.json(
        { ok: false, message: "Anda tidak memiliki akses untuk aksi ini." },
        { status: 403 }
      ),
    };
  }
  return { session };
}

export function isForeignKeyError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: string; errno?: number; cause?: { code?: string; errno?: number } };
  const code = err.code ?? err.cause?.code;
  const errno = err.errno ?? err.cause?.errno;
  return code === "ER_ROW_IS_REFERENCED_2" || errno === 1451 || errno === 1217;
}

export class TxRuleError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
