import { NextResponse } from "next/server";
import { inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { siswa } from "@/db/schema";
import { requireApiSession } from "@/lib/api-auth";

const batchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("move_class"),
    studentIds: z.array(z.coerce.number().int().positive()).min(1, "Pilih minimal satu santri"),
    targetKelasId: z.coerce.number().int().positive("Kelas tujuan wajib dipilih"),
  }),
  z.object({
    action: z.literal("graduate"),
    studentIds: z.array(z.coerce.number().int().positive()).min(1, "Pilih minimal satu santri"),
  }),
]);

export async function POST(request: Request) {
  const auth = await requireApiSession(["admin", "masterdata"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = batchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  if (parsed.data.action === "move_class") {
    await db
      .update(siswa)
      .set({ idKelas: parsed.data.targetKelasId })
      .where(inArray(siswa.idSiswa, parsed.data.studentIds));

    return NextResponse.json({
      ok: true,
      message: `${parsed.data.studentIds.length} santri berhasil dipindahkan ke kelas baru.`,
    });
  }

  await db
    .update(siswa)
    .set({ statusSiswa: "Lulus" })
    .where(inArray(siswa.idSiswa, parsed.data.studentIds));

  return NextResponse.json({
    ok: true,
    message: `${parsed.data.studentIds.length} santri berhasil diluluskan.`,
  });
}
