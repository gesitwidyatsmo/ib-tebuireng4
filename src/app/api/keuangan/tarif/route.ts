import { NextResponse } from "next/server";
import { and, asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  bulan,
  jenisBayar,
  siswa,
  tagihanBebas,
  tagihanBulanan,
} from "@/db/schema";
import { requireApiSession } from "@/lib/api-auth";

const generateBulananSchema = z.object({
  action: z.literal("generate_bulanan"),
  idJenisBayar: z.coerce.number().int().positive(),
  idKelas: z.coerce.number().int().positive(),
  tarifPutra: z.coerce.number().int().min(0),
  tarifPutri: z.coerce.number().int().min(0),
});

const generateBebasSchema = z.object({
  action: z.literal("generate_bebas"),
  idJenisBayar: z.coerce.number().int().positive(),
  idKelas: z.coerce.number().int().positive(),
  tarifPutra: z.coerce.number().int().min(0),
  tarifPutri: z.coerce.number().int().min(0),
});

const updateClassTarifSchema = z.object({
  action: z.literal("update_class"),
  tipeBayar: z.enum(["bulanan", "bebas"]),
  idJenisBayar: z.coerce.number().int().positive(),
  idKelas: z.coerce.number().int().positive(),
  tarifPutra: z.coerce.number().int().min(0),
  tarifPutri: z.coerce.number().int().min(0),
});

const updateStudentTarifSchema = z.object({
  action: z.literal("update_student"),
  tipeBayar: z.enum(["bulanan", "bebas"]),
  idJenisBayar: z.coerce.number().int().positive(),
  idSiswa: z.coerce.number().int().positive(),
  nominal: z.coerce.number().int().min(0),
});

const postSchema = z.discriminatedUnion("action", [
  generateBulananSchema,
  generateBebasSchema,
  updateClassTarifSchema,
  updateStudentTarifSchema,
]);

export async function GET(request: Request) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const idJenis = Number(searchParams.get("idJenisBayar"));
  const idKelasParam = searchParams.get("idKelas");

  if (!Number.isInteger(idJenis) || idJenis <= 0) {
    return NextResponse.json({ ok: false, message: "idJenisBayar wajib diisi" }, { status: 400 });
  }

  const [jenis] = await db
    .select()
    .from(jenisBayar)
    .where(eq(jenisBayar.idJenisBayar, idJenis))
    .limit(1);

  if (!jenis) {
    return NextResponse.json({ ok: false, message: "Jenis bayar tidak ditemukan" }, { status: 404 });
  }

  const kelasFilter =
    idKelasParam && idKelasParam !== "all" ? Number(idKelasParam) : null;

  if (jenis.tipeBayar === "bulanan") {
    const res = await db.execute(sql`
      SELECT s.idSiswa, s.nisSiswa, s.nmSiswa, s.jkSiswa, k.idKelas, k.nmKelas,
             COUNT(tb.idTagihanBulanan) AS jmlBulan,
             COALESCE(SUM(tb.jumlahBayar), 0) AS totalTagihan,
             COALESCE(MIN(tb.jumlahBayar), 0) AS tarifPerBulan,
             SUM(CASE WHEN tb.statusBayar = '1' THEN 1 ELSE 0 END) AS jmlLunas
      FROM tagihan_bulanan tb
      INNER JOIN siswa s ON s.idSiswa = tb.idSiswa
      LEFT JOIN kelas_siswa k ON k.idKelas = tb.idKelas
      WHERE tb.idJenisBayar = ${idJenis}
      ${kelasFilter ? sql`AND tb.idKelas = ${kelasFilter}` : sql``}
      GROUP BY s.idSiswa, s.nisSiswa, s.nmSiswa, s.jkSiswa, k.idKelas, k.nmKelas
      ORDER BY k.idKelas ASC, s.nmSiswa ASC
    `);
    return NextResponse.json({ ok: true, jenis, data: res[0] });
  }

  const res = await db.execute(sql`
    SELECT tb.idTagihanBebas, s.idSiswa, s.nisSiswa, s.nmSiswa, s.jkSiswa,
           k.idKelas, k.nmKelas, tb.totalTagihan, tb.statusBayar
    FROM tagihan_bebas tb
    INNER JOIN siswa s ON s.idSiswa = tb.idSiswa
    LEFT JOIN kelas_siswa k ON k.idKelas = tb.idKelas
    WHERE tb.idJenisBayar = ${idJenis}
    ${kelasFilter ? sql`AND tb.idKelas = ${kelasFilter}` : sql``}
    ORDER BY k.idKelas ASC, s.nmSiswa ASC
  `);
  return NextResponse.json({ ok: true, jenis, data: res[0] });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  const data = parsed.data;

  if (data.action === "generate_bulanan") {
    const [students, months, existingRows] = await Promise.all([
      db
        .select({ idSiswa: siswa.idSiswa, jkSiswa: siswa.jkSiswa })
        .from(siswa)
        .where(and(eq(siswa.idKelas, data.idKelas), eq(siswa.statusSiswa, "Aktif"))),
      db.select({ idBulan: bulan.idBulan }).from(bulan).orderBy(asc(bulan.urutan)),
      db
        .select({ idSiswa: tagihanBulanan.idSiswa })
        .from(tagihanBulanan)
        .where(eq(tagihanBulanan.idJenisBayar, data.idJenisBayar)),
    ]);

    const existingSet = new Set(existingRows.map((r) => r.idSiswa));
    const toCreate = students.filter((s) => !existingSet.has(s.idSiswa));

    if (toCreate.length === 0) {
      return NextResponse.json({
        ok: true,
        message: "Semua santri aktif di kelas ini sudah memiliki tagihan bulanan tersebut.",
      });
    }

    const valuesToInsert: Array<typeof tagihanBulanan.$inferInsert> = [];
    for (const s of toCreate) {
      const amount = s.jkSiswa === "P" ? data.tarifPutri : data.tarifPutra;
      for (const m of months) {
        valuesToInsert.push({
          idJenisBayar: data.idJenisBayar,
          idSiswa: s.idSiswa,
          idKelas: data.idKelas,
          idBulan: m.idBulan,
          jumlahBayar: amount,
          statusBayar: "0",
          caraBayar: "Tunai",
        });
      }
    }

    // Insert in chunks of 500 rows for MySQL packet safety
    for (let i = 0; i < valuesToInsert.length; i += 500) {
      await db.insert(tagihanBulanan).values(valuesToInsert.slice(i, i + 500));
    }

    return NextResponse.json({
      ok: true,
      message: `Tarif bulanan dibuat untuk ${toCreate.length} santri (${valuesToInsert.length} tagihan bulan).`,
    });
  }

  if (data.action === "generate_bebas") {
    const [students, existingRows] = await Promise.all([
      db
        .select({ idSiswa: siswa.idSiswa, jkSiswa: siswa.jkSiswa })
        .from(siswa)
        .where(and(eq(siswa.idKelas, data.idKelas), eq(siswa.statusSiswa, "Aktif"))),
      db
        .select({ idSiswa: tagihanBebas.idSiswa })
        .from(tagihanBebas)
        .where(eq(tagihanBebas.idJenisBayar, data.idJenisBayar)),
    ]);

    const existingSet = new Set(existingRows.map((r) => r.idSiswa));
    const toCreate = students.filter((s) => !existingSet.has(s.idSiswa));

    if (toCreate.length === 0) {
      return NextResponse.json({
        ok: true,
        message: "Semua santri aktif di kelas ini sudah memiliki tagihan bebas tersebut.",
      });
    }

    const valuesToInsert = toCreate.map((s) => ({
      idJenisBayar: data.idJenisBayar,
      idSiswa: s.idSiswa,
      idKelas: data.idKelas,
      totalTagihan: s.jkSiswa === "P" ? data.tarifPutri : data.tarifPutra,
      statusBayar: "0" as const,
      fotoBukti1: "",
      fotoBukti2: "",
      fotoBukti3: "",
    }));

    await db.insert(tagihanBebas).values(valuesToInsert);
    return NextResponse.json({
      ok: true,
      message: `Tarif bebas berhasil dibuat untuk ${toCreate.length} santri.`,
    });
  }

  if (data.action === "update_class") {
    const students = await db
      .select({ idSiswa: siswa.idSiswa, jkSiswa: siswa.jkSiswa })
      .from(siswa)
      .where(and(eq(siswa.idKelas, data.idKelas), eq(siswa.statusSiswa, "Aktif")));

    await db.transaction(async (tx) => {
      for (const s of students) {
        const amount = s.jkSiswa === "P" ? data.tarifPutri : data.tarifPutra;
        if (data.tipeBayar === "bulanan") {
          await tx
            .update(tagihanBulanan)
            .set({ jumlahBayar: amount })
            .where(
              and(
                eq(tagihanBulanan.idJenisBayar, data.idJenisBayar),
                eq(tagihanBulanan.idSiswa, s.idSiswa),
                eq(tagihanBulanan.statusBayar, "0")
              )
            );
        } else {
          await tx
            .update(tagihanBebas)
            .set({ totalTagihan: amount })
            .where(
              and(
                eq(tagihanBebas.idJenisBayar, data.idJenisBayar),
                eq(tagihanBebas.idSiswa, s.idSiswa),
                eq(tagihanBebas.statusBayar, "0")
              )
            );
        }
      }
    });

    return NextResponse.json({
      ok: true,
      message: "Tarif tagihan yang belum lunas di kelas tersebut berhasil diperbarui.",
    });
  }

  // update_student
  if (data.tipeBayar === "bulanan") {
    await db
      .update(tagihanBulanan)
      .set({ jumlahBayar: data.nominal })
      .where(
        and(
          eq(tagihanBulanan.idJenisBayar, data.idJenisBayar),
          eq(tagihanBulanan.idSiswa, data.idSiswa),
          eq(tagihanBulanan.statusBayar, "0")
        )
      );
  } else {
    await db
      .update(tagihanBebas)
      .set({ totalTagihan: data.nominal })
      .where(
        and(
          eq(tagihanBebas.idJenisBayar, data.idJenisBayar),
          eq(tagihanBebas.idSiswa, data.idSiswa),
          eq(tagihanBebas.statusBayar, "0")
        )
      );
  }

  return NextResponse.json({ ok: true, message: "Tarif santri diperbarui." });
}

export async function DELETE(request: Request) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const tipe = searchParams.get("tipe") === "bebas" ? "bebas" : "bulanan";
  const idJenis = Number(searchParams.get("idJenisBayar"));
  const idSiswa = Number(searchParams.get("idSiswa"));

  if (!Number.isInteger(idJenis) || !Number.isInteger(idSiswa)) {
    return NextResponse.json({ ok: false, message: "Parameter tidak valid" }, { status: 400 });
  }

  if (tipe === "bulanan") {
    await db
      .delete(tagihanBulanan)
      .where(
        and(
          eq(tagihanBulanan.idJenisBayar, idJenis),
          eq(tagihanBulanan.idSiswa, idSiswa),
          eq(tagihanBulanan.statusBayar, "0")
        )
      );
  } else {
    await db
      .delete(tagihanBebas)
      .where(
        and(
          eq(tagihanBebas.idJenisBayar, idJenis),
          eq(tagihanBebas.idSiswa, idSiswa),
          eq(tagihanBebas.statusBayar, "0")
        )
      );
  }

  return NextResponse.json({
    ok: true,
    message: "Tagihan belum lunas santri dihapus.",
  });
}
