import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { siswa, users } from "@/db/schema";
import {
  getSessionCookieOptions,
  hashPassword,
  hashStaffPassword,
  isModernPasswordHash,
  signSessionToken,
  verifyPassword,
  type SessionPayload,
} from "@/lib/auth";
import {
  checkLoginRateLimit,
  clearFailedLogin,
  getClientIp,
  recordFailedLogin,
} from "@/lib/rate-limit";
import { normalizeUserRole } from "@/lib/roles";

const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Username atau NIS wajib diisi"),
  password: z.string().min(1, "Password wajib diisi"),
  mode: z.enum(["auto", "staff", "santri"]).optional().default("auto"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          message: parsed.error.issues[0]?.message ?? "Data login tidak valid",
        },
        { status: 400 }
      );
    }

    const { identifier, password, mode } = parsed.data;
    const clientIp = getClientIp(request);
    const rate = checkLoginRateLimit(clientIp, identifier);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          ok: false,
          message: `Terlalu banyak percobaan login. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    let sessionPayload: SessionPayload | null = null;

    // 1. Cek tabel `users` (Admin / Petugas)
    if (mode === "auto" || mode === "staff") {
      const [staff] = await db
        .select({
          username: users.username,
          password: users.password,
          namaLengkap: users.namaLengkap,
          level: users.level,
          foto: users.foto,
        })
        .from(users)
        .where(and(eq(users.username, identifier), eq(users.blokir, "N")))
        .limit(1);

      if (staff && (await verifyPassword(password, staff.password, "staff"))) {
        const staffRole = normalizeUserRole(staff.level);
        if (staffRole) {
          await db
            .update(users)
            .set({
              lastLogin: sql`NOW()`,
              ...(!isModernPasswordHash(staff.password)
                ? { password: hashStaffPassword(password) }
                : {}),
            })
            .where(eq(users.username, staff.username));

          sessionPayload = {
            id: staff.username,
            username: staff.username,
            namaLengkap: staff.namaLengkap,
            role: staffRole,
            userType: "staff",
            foto: staff.foto || undefined,
          };
        }
      }
    }

    // 2. Cek tabel `siswa` (Santri / Wali Santri via NIS)
    if (!sessionPayload && (mode === "auto" || mode === "santri")) {
      const [student] = await db
        .select({
          idSiswa: siswa.idSiswa,
          nisSiswa: siswa.nisSiswa,
          nmSiswa: siswa.nmSiswa,
          password: siswa.password,
          foto: siswa.foto,
        })
        .from(siswa)
        .where(and(eq(siswa.nisSiswa, identifier), eq(siswa.statusSiswa, "Aktif")))
        .limit(1);

      if (student && (await verifyPassword(password, student.password, "santri"))) {
        if (
          student.password &&
          !student.password.startsWith("$2a$") &&
          !student.password.startsWith("$2b$") &&
          !student.password.startsWith("$2y$")
        ) {
          const upgraded = await hashPassword(password);
          await db
            .update(siswa)
            .set({ password: upgraded })
            .where(eq(siswa.idSiswa, student.idSiswa));
        }

        sessionPayload = {
          id: student.nisSiswa ?? String(student.idSiswa),
          username: student.nisSiswa ?? String(student.idSiswa),
          namaLengkap: student.nmSiswa ?? "Santri",
          role: "santri",
          userType: "santri",
          idSiswa: student.idSiswa,
          foto: student.foto || undefined,
        };
      }
    }

    if (!sessionPayload) {
      recordFailedLogin(clientIp, identifier);
      return NextResponse.json(
        {
          ok: false,
          message: "Username/NIS atau password salah, atau akun tidak aktif.",
        },
        { status: 401 }
      );
    }

    clearFailedLogin(clientIp, identifier);

    const token = await signSessionToken(sessionPayload);
    const response = NextResponse.json({
      ok: true,
      user: sessionPayload,
    });
    response.cookies.set({
      ...getSessionCookieOptions(),
      value: token,
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { ok: false, message: "Terjadi kesalahan saat memproses login" },
      { status: 500 }
    );
  }
}
