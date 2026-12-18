import { NextResponse } from "next/server";
import { asc, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { tahunAjaran } from "@/db/schema";
import { isForeignKeyError, requireApiSession } from "@/lib/api-auth";

const createSchema = z.object({
  nmTahunAjaran: z.string().trim().min(1, "Nama tahun ajaran wajib diisi").max(9),
  thnajaran: z.string().trim().max(10).optional().default(""),
  aktif: z.enum(["Y", "T"]).optional().default("T"),
});

const patchSchema = z.object({
  idTahunAjaran: z.coerce.number().int().positive(),
  action: z.enum(["update", "activate"]).optional().default("update"),
  nmTahunAjaran: z.string().trim().min(1).max(9).optional(),
  thnajaran: z.string().trim().max(10).optional(),
});

export async function GET() {
  const auth = await requireApiSession(["admin", "masterdata", "pembayaran"]);
  if ("error" in auth) return auth.error;

  const rows = await db
    .select()
    .from(tahunAjaran)
    .orderBy(asc(tahunAjaran.nmTahunAjaran));

  return NextResponse.json({ ok: true, data: rows });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["admin", "masterdata"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  const { nmTahunAjaran, thnajaran, aktif } = parsed.data;
  await db.transaction(async (tx) => {
    if (aktif === "Y") {
      await tx.update(tahunAjaran).set({ aktif: "T" });
    }
    await tx.insert(tahunAjaran).values({
      nmTahunAjaran,
      thnajaran: thnajaran || null,
      aktif,
    });
  });

  return NextResponse.json({ ok: true, message: "Tahun ajaran berhasil ditambahkan." });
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

  const { idTahunAjaran, action, nmTahunAjaran, thnajaran } = parsed.data;

  if (action === "activate") {
    await db.transaction(async (tx) => {
      await tx
        .update(tahunAjaran)
        .set({ aktif: "Y" })
        .where(eq(tahunAjaran.idTahunAjaran, idTahunAjaran));
      await tx
        .update(tahunAjaran)
        .set({ aktif: "T" })
        .where(ne(tahunAjaran.idTahunAjaran, idTahunAjaran));
    });
    return NextResponse.json({ ok: true, message: "Tahun ajaran diaktifkan." });
  }

  if (!nmTahunAjaran) {
    return NextResponse.json(
      { ok: false, message: "Nama tahun ajaran wajib diisi." },
      { status: 400 }
    );
  }

  await db
    .update(tahunAjaran)
    .set({
      nmTahunAjaran,
      ...(thnajaran !== undefined ? { thnajaran: thnajaran || null } : {}),
    })
    .where(eq(tahunAjaran.idTahunAjaran, idTahunAjaran));

  return NextResponse.json({ ok: true, message: "Tahun ajaran berhasil diperbarui." });
}

export async function DELETE(request: Request) {
  const auth = await requireApiSession(["admin", "masterdata"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ ok: false, message: "ID tidak valid" }, { status: 400 });
  }

  try {
    await db.delete(tahunAjaran).where(eq(tahunAjaran.idTahunAjaran, id));
    return NextResponse.json({ ok: true, message: "Tahun ajaran dihapus." });
  } catch (error) {
    if (isForeignKeyError(error)) {
      return NextResponse.json(
        {
          ok: false,
          message: "Tahun ajaran tidak dapat dihapus karena masih digunakan pada Jenis Bayar.",
        },
        { status: 409 }
      );
    }
    throw error;
  }
}
