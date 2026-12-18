import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { siswa, users } from "@/db/schema";
import { requireApiSession } from "@/lib/api-auth";
import { hashPassword, hashStaffPassword, verifyPassword } from "@/lib/auth";

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Password saat ini wajib diisi"),
  newPassword: z
    .string()
    .min(4, "Password baru minimal 4 karakter")
    .max(50, "Password baru maksimal 50 karakter"),
});

export async function PATCH(request: Request) {
  const auth = await requireApiSession();
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  const { currentPassword, newPassword } = parsed.data;

  if (auth.session.userType === "santri") {
    const idSiswa = auth.session.idSiswa ?? 0;
    const [student] = await db
      .select({ idSiswa: siswa.idSiswa, password: siswa.password })
      .from(siswa)
      .where(eq(siswa.idSiswa, idSiswa))
      .limit(1);

    if (!student || !(await verifyPassword(currentPassword, student.password, "santri"))) {
      return NextResponse.json(
        { ok: false, message: "Password saat ini tidak sesuai." },
        { status: 400 }
      );
    }

    await db
      .update(siswa)
      .set({ password: await hashPassword(newPassword) })
      .where(eq(siswa.idSiswa, idSiswa));

    return NextResponse.json({ ok: true, message: "Password akun berhasil diperbarui." });
  }

  const [staff] = await db
    .select({ username: users.username, password: users.password })
    .from(users)
    .where(eq(users.username, auth.session.username))
    .limit(1);

  if (!staff || !(await verifyPassword(currentPassword, staff.password, "staff"))) {
    return NextResponse.json(
      { ok: false, message: "Password saat ini tidak sesuai." },
      { status: 400 }
    );
  }

  await db
    .update(users)
    .set({ password: hashStaffPassword(newPassword) })
    .where(eq(users.username, auth.session.username));

  return NextResponse.json({ ok: true, message: "Password akun berhasil diperbarui." });
}
