import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { posBayar } from "@/db/schema";
import { isForeignKeyError, requireApiSession } from "@/lib/api-auth";

const posSchema = z.object({
  nmPosBayar: z.string().trim().min(1, "Nama pos bayar wajib diisi").max(100),
  ketPosBayar: z.string().trim().max(100).optional().default(""),
  posUmum: z.coerce.number().int().optional().default(0),
  posPmb: z.coerce.number().int().optional().default(0),
  posKost: z.coerce.number().int().optional().default(0),
});

export async function GET() {
  const auth = await requireApiSession(["admin", "pembayaran", "pembangunan", "kosmakan"]);
  if ("error" in auth) return auth.error;

  const rows = await db.select().from(posBayar).orderBy(asc(posBayar.idPosBayar));
  return NextResponse.json({ ok: true, data: rows });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = posSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  await db.insert(posBayar).values(parsed.data);
  return NextResponse.json({ ok: true, message: "Pos bayar berhasil ditambahkan." });
}

export async function PATCH(request: Request) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = posSchema
    .extend({ idPosBayar: z.coerce.number().int().positive() })
    .safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  const { idPosBayar, ...rest } = parsed.data;
  await db.update(posBayar).set(rest).where(eq(posBayar.idPosBayar, idPosBayar));
  return NextResponse.json({ ok: true, message: "Pos bayar diperbarui." });
}

export async function DELETE(request: Request) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ ok: false, message: "ID pos bayar tidak valid" }, { status: 400 });
  }

  try {
    await db.delete(posBayar).where(eq(posBayar.idPosBayar, id));
    return NextResponse.json({ ok: true, message: "Pos bayar dihapus." });
  } catch (error) {
    if (isForeignKeyError(error)) {
      return NextResponse.json(
        { ok: false, message: "Pos bayar masih dipakai oleh Jenis Pembayaran." },
        { status: 409 }
      );
    }
    throw error;
  }
}
