import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { kelasSiswa } from "@/db/schema";
import { isForeignKeyError, requireApiSession } from "@/lib/api-auth";

const kelasSchema = z.object({
  nmKelas: z.string().trim().min(1, "Nama kelas wajib diisi").max(20),
  ketKelas: z.string().trim().max(255).optional().default(""),
  biayaDaftarBaru: z.coerce.number().int().min(0).optional().default(0),
  biayaDaftarNaikunit: z.coerce.number().int().min(0).optional().default(0),
});

const patchSchema = kelasSchema.extend({
  idKelas: z.coerce.number().int().positive(),
});

export async function GET() {
  const auth = await requireApiSession(["admin", "masterdata", "pembayaran"]);
  if ("error" in auth) return auth.error;

  const res = await db.execute(sql`
    SELECT k.idKelas, k.nmKelas, k.ketKelas, k.biaya_daftar_baru AS biayaDaftarBaru,
           k.biaya_daftar_naikunit AS biayaDaftarNaikunit,
           COUNT(CASE WHEN s.statusSiswa = 'Aktif' THEN 1 END) AS totalSantriAktif
    FROM kelas_siswa k
    LEFT JOIN siswa s ON s.idKelas = k.idKelas
    GROUP BY k.idKelas, k.nmKelas, k.ketKelas, k.biaya_daftar_baru, k.biaya_daftar_naikunit
    ORDER BY k.idKelas ASC
  `);

  const rows = res[0] as unknown as Array<{
    idKelas: number;
    nmKelas: string | null;
    ketKelas: string | null;
    biayaDaftarBaru: number;
    biayaDaftarNaikunit: number;
    totalSantriAktif: number;
  }>;

  return NextResponse.json({
    ok: true,
    data: rows.map((r) => ({ ...r, totalSantriAktif: Number(r.totalSantriAktif ?? 0) })),
  });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["admin", "masterdata"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = kelasSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  await db.insert(kelasSiswa).values({
    nmKelas: parsed.data.nmKelas,
    ketKelas: parsed.data.ketKelas,
    biayaDaftarBaru: parsed.data.biayaDaftarBaru,
    biayaDaftarNaikunit: parsed.data.biayaDaftarNaikunit,
  });

  return NextResponse.json({ ok: true, message: "Kelas berhasil ditambahkan." });
}

export async function PATCH(request: Request) {
  const auth = await requireApiSession(["admin", "masterdata"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  await db
    .update(kelasSiswa)
    .set({
      nmKelas: parsed.data.nmKelas,
      ketKelas: parsed.data.ketKelas,
      biayaDaftarBaru: parsed.data.biayaDaftarBaru,
      biayaDaftarNaikunit: parsed.data.biayaDaftarNaikunit,
    })
    .where(eq(kelasSiswa.idKelas, parsed.data.idKelas));

  return NextResponse.json({ ok: true, message: "Data kelas berhasil diperbarui." });
}

export async function DELETE(request: Request) {
  const auth = await requireApiSession(["admin", "masterdata"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ ok: false, message: "ID kelas tidak valid" }, { status: 400 });
  }

  try {
    await db.delete(kelasSiswa).where(eq(kelasSiswa.idKelas, id));
    return NextResponse.json({ ok: true, message: "Data kelas dihapus." });
  } catch (error) {
    if (isForeignKeyError(error)) {
      return NextResponse.json(
        {
          ok: false,
          message: "Kelas tidak dapat dihapus karena masih memiliki data santri atau tagihan.",
        },
        { status: 409 }
      );
    }
    throw error;
  }
}
