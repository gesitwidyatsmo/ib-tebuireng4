import { NextResponse } from "next/server";
import { asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { jenisBayar, posBayar, tahunAjaran } from "@/db/schema";
import { isForeignKeyError, requireApiSession } from "@/lib/api-auth";

const jenisSchema = z.object({
  idPosBayar: z.coerce.number().int().positive("Pos bayar wajib dipilih"),
  idTahunAjaran: z.coerce.number().int().positive("Tahun ajaran wajib dipilih"),
  nmJenisBayar: z.string().trim().min(1, "Nama jenis bayar wajib diisi").max(100),
  tipeBayar: z.enum(["bulanan", "bebas"]),
});

export async function GET(request: Request) {
  const auth = await requireApiSession(["admin", "pembayaran"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const tahunParam = searchParams.get("tahun");

  let whereClause;
  if (tahunParam && tahunParam !== "all") {
    const tid = Number(tahunParam);
    if (Number.isInteger(tid) && tid > 0) {
      whereClause = eq(jenisBayar.idTahunAjaran, tid);
    }
  }

  const rows = await db
    .select({
      idJenisBayar: jenisBayar.idJenisBayar,
      idPosBayar: jenisBayar.idPosBayar,
      nmPosBayar: posBayar.nmPosBayar,
      idTahunAjaran: jenisBayar.idTahunAjaran,
      nmTahunAjaran: tahunAjaran.nmTahunAjaran,
      aktif: tahunAjaran.aktif,
      nmJenisBayar: jenisBayar.nmJenisBayar,
      tipeBayar: jenisBayar.tipeBayar,
    })
    .from(jenisBayar)
    .leftJoin(posBayar, eq(jenisBayar.idPosBayar, posBayar.idPosBayar))
    .leftJoin(tahunAjaran, eq(jenisBayar.idTahunAjaran, tahunAjaran.idTahunAjaran))
    .where(whereClause)
    .orderBy(desc(tahunAjaran.nmTahunAjaran), asc(jenisBayar.idJenisBayar));

  return NextResponse.json({ ok: true, data: rows });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = jenisSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  await db.insert(jenisBayar).values(parsed.data);
  return NextResponse.json({ ok: true, message: "Jenis pembayaran berhasil ditambahkan." });
}

export async function PATCH(request: Request) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = jenisSchema
    .extend({ idJenisBayar: z.coerce.number().int().positive() })
    .safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  const { idJenisBayar, ...rest } = parsed.data;
  await db
    .update(jenisBayar)
    .set(rest)
    .where(eq(jenisBayar.idJenisBayar, idJenisBayar));

  return NextResponse.json({ ok: true, message: "Jenis pembayaran diperbarui." });
}

export async function DELETE(request: Request) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ ok: false, message: "ID jenis bayar tidak valid" }, { status: 400 });
  }

  try {
    await db.delete(jenisBayar).where(eq(jenisBayar.idJenisBayar, id));
    return NextResponse.json({ ok: true, message: "Jenis pembayaran dihapus." });
  } catch (error) {
    if (isForeignKeyError(error)) {
      return NextResponse.json(
        {
          ok: false,
          message: "Jenis pembayaran tidak bisa dihapus karena sudah memiliki tagihan santri.",
        },
        { status: 409 }
      );
    }
    throw error;
  }
}
