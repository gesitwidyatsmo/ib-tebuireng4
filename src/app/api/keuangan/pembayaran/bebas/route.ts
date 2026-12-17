import { NextResponse } from "next/server";
import { asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { tagihanBebas, tagihanBebasBayar } from "@/db/schema";
import { requireApiSession, TxRuleError } from "@/lib/api-auth";

const payBebasSchema = z.object({
  idTagihanBebas: z.coerce.number().int().positive(),
  jumlahBayar: z.coerce.number().int().positive("Nominal bayar harus lebih dari 0"),
  tglBayar: z.string().trim().min(10).max(19).optional(),
  caraBayar: z.enum(["Tunai", "Transfer"]).default("Tunai"),
  ketBayar: z.string().trim().min(1).max(100).default("Angsuran"),
});

const rejectSchema = z.object({
  idTagihanBebas: z.coerce.number().int().positive(),
  alasan: z.string().trim().max(255).optional().default("Bukti ditolak admin"),
});

function normalizeDatetime(input?: string): string {
  const clean = (input ?? "").trim();
  if (!clean) {
    return new Date().toISOString().slice(0, 19).replace("T", " ");
  }
  return clean.length === 10 ? `${clean} 00:00:00` : clean.slice(0, 19);
}

async function recalculateStatusBebas(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  idTagihanBebas: number,
  totalTagihan: number
) {
  const [sumRow] = await tx
    .select({ total: sql<number>`COALESCE(SUM(jumlahBayar), 0)` })
    .from(tagihanBebasBayar)
    .where(eq(tagihanBebasBayar.idTagihanBebas, idTagihanBebas));

  const totalDibayar = Number(sumRow?.total ?? 0);
  const nextStatus: "0" | "1" | "2" =
    totalDibayar <= 0 ? "0" : totalDibayar < totalTagihan ? "1" : "2";

  await tx
    .update(tagihanBebas)
    .set({ statusBayar: nextStatus })
    .where(eq(tagihanBebas.idTagihanBebas, idTagihanBebas));

  return { totalDibayar, statusBayar: nextStatus };
}

export async function GET(request: Request) {
  const auth = await requireApiSession(["admin", "pembayaran"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const idTagihanBebas = Number(searchParams.get("idTagihanBebas"));
  if (!Number.isInteger(idTagihanBebas) || idTagihanBebas <= 0) {
    return NextResponse.json({ ok: false, message: "idTagihanBebas tidak valid" }, { status: 400 });
  }

  const [tagihan] = await db
    .select()
    .from(tagihanBebas)
    .where(eq(tagihanBebas.idTagihanBebas, idTagihanBebas))
    .limit(1);

  if (!tagihan) {
    return NextResponse.json({ ok: false, message: "Tagihan tidak ditemukan" }, { status: 404 });
  }

  const history = await db
    .select()
    .from(tagihanBebasBayar)
    .where(eq(tagihanBebasBayar.idTagihanBebas, idTagihanBebas))
    .orderBy(asc(tagihanBebasBayar.idTagihanBebasBayar));

  return NextResponse.json({ ok: true, tagihan, history });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["admin", "pembayaran"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = payBebasSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  try {
    const result = await db.transaction(async (tx) => {
      const lockRes = await tx.execute(
        sql`SELECT idTagihanBebas, totalTagihan FROM tagihan_bebas WHERE idTagihanBebas = ${d.idTagihanBebas} LIMIT 1 FOR UPDATE`
      );
      const tagihan = (
        lockRes[0] as unknown as Array<{ idTagihanBebas: number; totalTagihan: number }>
      )[0];
      if (!tagihan) {
        throw new TxRuleError(404, "Tagihan tidak ditemukan");
      }

      const [sumRow] = await tx
        .select({ total: sql<number>`COALESCE(SUM(jumlahBayar), 0)` })
        .from(tagihanBebasBayar)
        .where(eq(tagihanBebasBayar.idTagihanBebas, d.idTagihanBebas));

      const sudahBayar = Number(sumRow?.total ?? 0);
      const totalTagihan = Number(tagihan.totalTagihan ?? 0);
      const sisa = Math.max(0, totalTagihan - sudahBayar);

      if (d.jumlahBayar > sisa) {
        throw new TxRuleError(400, `Nominal pembayaran melebihi sisa tagihan (${sisa}).`);
      }

      await tx.insert(tagihanBebasBayar).values({
        idTagihanBebas: d.idTagihanBebas,
        tglBayar: normalizeDatetime(d.tglBayar),
        jumlahBayar: d.jumlahBayar,
        ketBayar: d.ketBayar,
        caraBayar: d.caraBayar,
      });
      return recalculateStatusBebas(tx, d.idTagihanBebas, totalTagihan);
    });

    return NextResponse.json({
      ok: true,
      message:
        result.statusBayar === "2"
          ? "Pembayaran berhasil dicatat dan tagihan dinyatakan LUNAS."
          : "Angsuran tagihan bebas berhasil dicatat.",
      ...result,
    });
  } catch (err) {
    if (err instanceof TxRuleError) {
      return NextResponse.json({ ok: false, message: err.message }, { status: err.status });
    }
    throw err;
  }
}

export async function PATCH(request: Request) {
  const auth = await requireApiSession(["admin", "pembayaran"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = rejectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  await db
    .update(tagihanBebas)
    .set({
      fotoBukti1: "",
      fotoBukti2: "",
      fotoBukti3: "",
      keterangan: parsed.data.alasan,
    })
    .where(eq(tagihanBebas.idTagihanBebas, parsed.data.idTagihanBebas));

  return NextResponse.json({ ok: true, message: "Bukti transfer bebas ditolak." });
}

export async function DELETE(request: Request) {
  const auth = await requireApiSession(["admin", "pembayaran"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const idBayar = Number(searchParams.get("id"));
  if (!Number.isInteger(idBayar) || idBayar <= 0) {
    return NextResponse.json({ ok: false, message: "ID pembayaran tidak valid" }, { status: 400 });
  }

  const [bayarRow] = await db
    .select()
    .from(tagihanBebasBayar)
    .where(eq(tagihanBebasBayar.idTagihanBebasBayar, idBayar))
    .limit(1);

  if (!bayarRow || !bayarRow.idTagihanBebas) {
    return NextResponse.json({ ok: false, message: "Data pembayaran tidak ditemukan" }, { status: 404 });
  }

  const [tagihan] = await db
    .select()
    .from(tagihanBebas)
    .where(eq(tagihanBebas.idTagihanBebas, bayarRow.idTagihanBebas))
    .limit(1);

  await db.transaction(async (tx) => {
    await tx
      .delete(tagihanBebasBayar)
      .where(eq(tagihanBebasBayar.idTagihanBebasBayar, idBayar));
    if (tagihan) {
      await recalculateStatusBebas(
        tx,
        tagihan.idTagihanBebas,
        Number(tagihan.totalTagihan ?? 0)
      );
    }
  });

  return NextResponse.json({ ok: true, message: "Cicilan dihapus & status tagihan diperbarui." });
}
