import { NextResponse } from "next/server";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { tagihanBulanan, tagihanBulananBayar } from "@/db/schema";
import { requireApiSession, TxRuleError } from "@/lib/api-auth";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("pay"),
    idTagihanBulanan: z.coerce.number().int().positive(),
    tglBayar: z.string().trim().min(10).max(19).optional(),
    caraBayar: z.enum(["Tunai", "Transfer"]).default("Tunai"),
  }),
  z.object({
    action: z.literal("pay_batch"),
    ids: z.array(z.coerce.number().int().positive()).min(1),
    tglBayar: z.string().trim().min(10).max(19).optional(),
    caraBayar: z.enum(["Tunai", "Transfer"]).default("Tunai"),
  }),
  z.object({
    action: z.literal("unpay"),
    idTagihanBulanan: z.coerce.number().int().positive(),
    clearCicilan: z.boolean().optional().default(false),
  }),
  z.object({
    action: z.literal("angsur"),
    idTagihanBulanan: z.coerce.number().int().positive(),
    jumlahBayar: z.coerce.number().int().positive("Nominal angsuran harus lebih dari 0"),
    tglBayar: z.string().trim().min(10).max(19).optional(),
    caraBayar: z.enum(["Tunai", "Transfer"]).default("Tunai"),
  }),
  z.object({
    action: z.literal("reject_bukti"),
    idTagihanBulanan: z.coerce.number().int().positive(),
    alasan: z.string().trim().max(255).optional().default("Bukti ditolak admin"),
  }),
]);

function normalizeDatetime(input?: string): string {
  const clean = (input ?? "").trim();
  if (!clean) {
    return new Date().toISOString().slice(0, 19).replace("T", " ");
  }
  return clean.length === 10 ? `${clean} 00:00:00` : clean.slice(0, 19);
}

export async function GET(request: Request) {
  const auth = await requireApiSession(["admin", "pembayaran"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const idSiswa = Number(searchParams.get("idSiswa"));
  const idJenisBayar = Number(searchParams.get("idJenisBayar"));

  if (!Number.isInteger(idSiswa) || !Number.isInteger(idJenisBayar)) {
    return NextResponse.json({ ok: false, message: "Parameter tidak valid" }, { status: 400 });
  }

  const res = await db.execute(sql`
    SELECT tb.idTagihanBulanan, tb.idJenisBayar, tb.idSiswa, tb.idKelas, tb.idBulan,
           b.nmBulan, b.urutan, tb.jumlahBayar, tb.tglBayar, tb.tglUpdate,
           tb.statusBayar, tb.caraBayar,
           tb.foto_bukti1 AS fotoBukti1, tb.foto_bukti2 AS fotoBukti2, tb.foto_bukti3 AS fotoBukti3,
           tb.keterangan,
           COALESCE((SELECT SUM(tbb.jumlahBayar) FROM tagihan_bulanan_bayar tbb WHERE tbb.idTagihanBulanan = tb.idTagihanBulanan), 0) AS totalCicilan
    FROM tagihan_bulanan tb
    LEFT JOIN bulan b ON b.idBulan = tb.idBulan
    WHERE tb.idSiswa = ${idSiswa} AND tb.idJenisBayar = ${idJenisBayar}
    ORDER BY b.urutan ASC
  `);

  return NextResponse.json({ ok: true, data: res[0] });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["admin", "pembayaran"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  const d = parsed.data;

  if (d.action === "pay") {
    const dt = normalizeDatetime(d.tglBayar);
    await db
      .update(tagihanBulanan)
      .set({ statusBayar: "1", caraBayar: d.caraBayar, tglBayar: dt, tglUpdate: dt })
      .where(eq(tagihanBulanan.idTagihanBulanan, d.idTagihanBulanan));
    return NextResponse.json({ ok: true, message: "Tagihan bulan berhasil dilunasi." });
  }

  if (d.action === "pay_batch") {
    const dt = normalizeDatetime(d.tglBayar);
    await db
      .update(tagihanBulanan)
      .set({ statusBayar: "1", caraBayar: d.caraBayar, tglBayar: dt, tglUpdate: dt })
      .where(inArray(tagihanBulanan.idTagihanBulanan, d.ids));
    return NextResponse.json({
      ok: true,
      message: `${d.ids.length} tagihan bulan berhasil dilunasi.`,
    });
  }

  if (d.action === "unpay") {
    await db.transaction(async (tx) => {
      await tx
        .update(tagihanBulanan)
        .set({ statusBayar: "0" })
        .where(eq(tagihanBulanan.idTagihanBulanan, d.idTagihanBulanan));
      if (d.clearCicilan) {
        await tx
          .delete(tagihanBulananBayar)
          .where(eq(tagihanBulananBayar.idTagihanBulanan, d.idTagihanBulanan));
      }
    });
    return NextResponse.json({ ok: true, message: "Status pembayaran dibatalkan." });
  }

  if (d.action === "reject_bukti") {
    await db
      .update(tagihanBulanan)
      .set({
        fotoBukti1: "",
        fotoBukti2: "",
        fotoBukti3: "",
        keterangan: d.alasan,
      })
      .where(
        and(
          eq(tagihanBulanan.idTagihanBulanan, d.idTagihanBulanan),
          eq(tagihanBulanan.statusBayar, "0")
        )
      );
    return NextResponse.json({ ok: true, message: "Bukti transfer ditolak dan dibersihkan." });
  }

  // angsur
  const tglShort = (d.tglBayar ?? new Date().toISOString().slice(0, 10)).slice(0, 10);
  const dt = normalizeDatetime(d.tglBayar);

  try {
    const lunas = await db.transaction(async (tx) => {
      const lockRes = await tx.execute(
        sql`SELECT idTagihanBulanan, idSiswa, idJenisBayar, jumlahBayar FROM tagihan_bulanan WHERE idTagihanBulanan = ${d.idTagihanBulanan} LIMIT 1 FOR UPDATE`
      );
      const tagihan = (
        lockRes[0] as unknown as Array<{
          idTagihanBulanan: number;
          idSiswa: number;
          idJenisBayar: number;
          jumlahBayar: number;
        }>
      )[0];

      if (!tagihan) {
        throw new TxRuleError(404, "Tagihan tidak ditemukan");
      }

      const cicilSumRes = await tx
        .select({ total: sql<number>`COALESCE(SUM(jumlahBayar), 0)` })
        .from(tagihanBulananBayar)
        .where(eq(tagihanBulananBayar.idTagihanBulanan, d.idTagihanBulanan));

      const sudahDicicil = Number(cicilSumRes[0]?.total ?? 0);
      const tagihanTotal = Number(tagihan.jumlahBayar ?? 0);
      const baruTotal = sudahDicicil + d.jumlahBayar;

      if (baruTotal > tagihanTotal) {
        throw new TxRuleError(
          400,
          `Nominal melebihi sisa tagihan (${Math.max(0, tagihanTotal - sudahDicicil)}).`
        );
      }

      await tx.insert(tagihanBulananBayar).values({
        idTagihanBulanan: d.idTagihanBulanan,
        idSiswa: tagihan.idSiswa,
        idJenisBayar: tagihan.idJenisBayar,
        tglBayar: tglShort,
        jumlahBayar: d.jumlahBayar,
        caraBayar: d.caraBayar,
      });

      await tx
        .update(tagihanBulanan)
        .set({
          caraBayar: d.caraBayar,
          statusBayar: baruTotal >= tagihanTotal ? "1" : "0",
          tglBayar: dt,
          tglUpdate: dt,
        })
        .where(eq(tagihanBulanan.idTagihanBulanan, d.idTagihanBulanan));

      return baruTotal >= tagihanTotal;
    });

    return NextResponse.json({
      ok: true,
      message: lunas
        ? "Angsuran dicatat dan tagihan dinyatakan LUNAS."
        : "Angsuran bulanan berhasil dicatat.",
    });
  } catch (err) {
    if (err instanceof TxRuleError) {
      return NextResponse.json({ ok: false, message: err.message }, { status: err.status });
    }
    throw err;
  }
}
