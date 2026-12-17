import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { identitas } from "@/db/schema";
import { requireApiSession } from "@/lib/api-auth";

const identitasSchema = z.object({
  npsn: z.string().trim().min(1, "NPSN wajib diisi").max(8),
  nmSekolah: z.string().trim().min(1, "Nama pondok/sekolah wajib diisi").max(100),
  alamat: z.string().trim().max(255).optional().default(""),
  kabupaten: z.string().trim().max(100).optional().default(""),
  propinsi: z.string().trim().max(100).optional().default(""),
  nipKepsek: z.string().trim().max(20).optional().default(""),
  nmKepsek: z.string().trim().max(100).optional().default(""),
  nipKaTu: z.string().trim().max(20).optional().default(""),
  nmKaTu: z.string().trim().max(100).optional().default(""),
  nipBendahara: z.string().trim().max(20).optional().default(""),
  nmBendahara: z.string().trim().max(100).optional().default(""),
  waApi: z.string().trim().max(20).optional().default(""),
});

export async function GET() {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const [row] = await db.select().from(identitas).limit(1);
  return NextResponse.json({ ok: true, data: row ?? null });
}

export async function PATCH(request: Request) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = identitasSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const [existing] = await db.select({ npsn: identitas.npsn }).from(identitas).limit(1);
  if (!existing) {
    return NextResponse.json({ ok: false, message: "Data identitas belum ada." }, { status: 404 });
  }

  await db
    .update(identitas)
    .set({
      npsn: d.npsn,
      nmSekolah: d.nmSekolah,
      alamat: d.alamat,
      kabupaten: d.kabupaten,
      propinsi: d.propinsi,
      nipKepsek: d.nipKepsek,
      nmKepsek: d.nmKepsek,
      nipKaTu: d.nipKaTu,
      nmKaTu: d.nmKaTu,
      nipBendahara: d.nipBendahara,
      nmBendahara: d.nmBendahara,
      waApi: d.waApi,
    })
    .where(eq(identitas.npsn, existing.npsn));

  return NextResponse.json({ ok: true, message: "Identitas pondok berhasil diperbarui." });
}
