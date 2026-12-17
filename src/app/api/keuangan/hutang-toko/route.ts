import { NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { angsurantoko, hutangtoko } from "@/db/schema";
import { requireApiSession, TxRuleError } from "@/lib/api-auth";

const createHutangSchema = z.object({
  action: z.literal("create_hutang"),
  hutangke: z.string().trim().min(1, "Tujuan hutang wajib diisi").max(50),
  ket: z.string().trim().min(1, "Nama peminjam / keterangan wajib diisi").max(100),
  nominal: z.coerce.number().int().positive("Nominal harus lebih dari 0"),
  tanggal: z.string().trim().optional(),
});

const createAngsuranSchema = z.object({
  action: z.literal("create_angsuran"),
  idHutangtoko: z.string().trim().min(1).max(10),
  angsuran: z.coerce.number().int().positive("Nominal angsuran harus lebih dari 0"),
  keterangan: z.string().trim().max(255).optional().default(""),
  tanggal: z.string().trim().optional(),
});

const postSchema = z.discriminatedUnion("action", [
  createHutangSchema,
  createAngsuranSchema,
]);

export async function GET(request: Request) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const idHutang = searchParams.get("id");

  if (idHutang) {
    const [hutang] = await db
      .select()
      .from(hutangtoko)
      .where(eq(hutangtoko.idHutangtoko, idHutang))
      .limit(1);

    if (!hutang) {
      return NextResponse.json({ ok: false, message: "Data hutang tidak ditemukan" }, { status: 404 });
    }

    const angsuran = await db
      .select()
      .from(angsurantoko)
      .where(eq(angsurantoko.idHutangtoko, idHutang))
      .orderBy(desc(angsurantoko.tanggal), desc(angsurantoko.idAngsurantoko));

    return NextResponse.json({ ok: true, hutang, angsuran });
  }

  const rows = await db
    .select()
    .from(hutangtoko)
    .orderBy(desc(hutangtoko.tanggal), desc(hutangtoko.idHutangtoko));

  const totalSisa = rows.reduce((sum, r) => sum + Number(r.sisa ?? 0), 0);

  return NextResponse.json({ ok: true, data: rows, totalSisa });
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

  const today = new Date().toISOString().slice(0, 10);

  if (parsed.data.action === "create_hutang") {
    const d = parsed.data;
    const newId = await db.transaction(async (tx) => {
      const res = await tx.execute(
        sql`SELECT COALESCE(MAX(CAST(SUBSTRING(id_hutangtoko, 3) AS UNSIGNED)), 0) AS maxNum FROM hutangtoko WHERE id_hutangtoko REGEXP '^HT[0-9]+$'`
      );
      const maxNum = Number(
        ((res[0] as unknown as Array<{ maxNum: number }>)[0]?.maxNum ?? 0)
      );
      const code = `HT${String(maxNum + 1).padStart(3, "0")}`;

      await tx.insert(hutangtoko).values({
        idHutangtoko: code,
        hutangke: d.hutangke,
        tanggal: (d.tanggal || today).slice(0, 10),
        ket: d.ket,
        nominal: d.nominal,
        sisa: d.nominal,
      });
      return code;
    });

    return NextResponse.json({
      ok: true,
      message: `Hutang toko ${newId} berhasil dicatat.`,
      id: newId,
    });
  }

  const d = parsed.data;
  try {
    await db.transaction(async (tx) => {
      const lockRes = await tx.execute(
        sql`SELECT id_hutangtoko AS idHutangtoko, nominal, sisa FROM hutangtoko WHERE id_hutangtoko = ${d.idHutangtoko} LIMIT 1 FOR UPDATE`
      );
      const hutang = (
        lockRes[0] as unknown as Array<{ idHutangtoko: string; nominal: number; sisa: number }>
      )[0];

      if (!hutang) {
        throw new TxRuleError(404, "Data hutang tidak ditemukan");
      }

      const [existingSumRow] = await tx
        .select({ total: sql<number>`COALESCE(SUM(angsuran), 0)` })
        .from(angsurantoko)
        .where(eq(angsurantoko.idHutangtoko, d.idHutangtoko));

      const sisaSaatIni = Math.max(0, Number(hutang.nominal) - Number(existingSumRow?.total ?? 0));
      if (d.angsuran > sisaSaatIni) {
        throw new TxRuleError(400, `Nominal angsuran melebihi sisa hutang (${sisaSaatIni}).`);
      }

      const res = await tx.execute(
        sql`SELECT COALESCE(MAX(CAST(SUBSTRING(id_angsurantoko, 3) AS UNSIGNED)), 0) AS maxNum FROM angsurantoko WHERE id_angsurantoko REGEXP '^AP[0-9]+$' FOR UPDATE`
      );
      const maxNum = Number(
        ((res[0] as unknown as Array<{ maxNum: number }>)[0]?.maxNum ?? 0)
      );
      const code = `AP${String(maxNum + 1).padStart(3, "0")}`;

      await tx.insert(angsurantoko).values({
        idAngsurantoko: code,
        idHutangtoko: d.idHutangtoko,
        tanggal: (d.tanggal || today).slice(0, 10),
        angsuran: d.angsuran,
        keterangan: d.keterangan,
      });

      const [sumRow] = await tx
        .select({ total: sql<number>`COALESCE(SUM(angsuran), 0)` })
        .from(angsurantoko)
        .where(eq(angsurantoko.idHutangtoko, d.idHutangtoko));

      const sisaBaru = Math.max(0, Number(hutang.nominal) - Number(sumRow?.total ?? 0));
      await tx
        .update(hutangtoko)
        .set({ sisa: sisaBaru })
        .where(eq(hutangtoko.idHutangtoko, d.idHutangtoko));
    });

    return NextResponse.json({ ok: true, message: "Angsuran hutang toko berhasil dicatat." });
  } catch (err) {
    if (err instanceof TxRuleError) {
      return NextResponse.json({ ok: false, message: err.message }, { status: err.status });
    }
    throw err;
  }
}

export async function DELETE(request: Request) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") === "angsuran" ? "angsuran" : "hutang";
  const id = (searchParams.get("id") ?? "").trim();

  if (!id) {
    return NextResponse.json({ ok: false, message: "ID wajib diisi" }, { status: 400 });
  }

  if (type === "angsuran") {
    const [ang] = await db
      .select()
      .from(angsurantoko)
      .where(eq(angsurantoko.idAngsurantoko, id))
      .limit(1);

    if (!ang) {
      return NextResponse.json({ ok: false, message: "Angsuran tidak ditemukan" }, { status: 404 });
    }

    await db.transaction(async (tx) => {
      await tx.delete(angsurantoko).where(eq(angsurantoko.idAngsurantoko, id));

      const [hutang] = await tx
        .select()
        .from(hutangtoko)
        .where(eq(hutangtoko.idHutangtoko, ang.idHutangtoko))
        .limit(1);

      if (hutang) {
        const [sumRow] = await tx
          .select({ total: sql<number>`COALESCE(SUM(angsuran), 0)` })
          .from(angsurantoko)
          .where(eq(angsurantoko.idHutangtoko, ang.idHutangtoko));

        const sisaBaru = Math.max(0, hutang.nominal - Number(sumRow?.total ?? 0));
        await tx
          .update(hutangtoko)
          .set({ sisa: sisaBaru })
          .where(eq(hutangtoko.idHutangtoko, ang.idHutangtoko));
      }
    });

    return NextResponse.json({ ok: true, message: "Angsuran dihapus & sisa hutang diperbarui." });
  }

  await db.transaction(async (tx) => {
    await tx.delete(angsurantoko).where(eq(angsurantoko.idHutangtoko, id));
    await tx.delete(hutangtoko).where(eq(hutangtoko.idHutangtoko, id));
  });

  return NextResponse.json({ ok: true, message: "Data hutang toko beserta angsurannya dihapus." });
}
