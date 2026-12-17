import { NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { info, infoGuru } from "@/db/schema";
import { requireApiSession } from "@/lib/api-auth";

const infoSchema = z.object({
  target: z.enum(["santri", "guru"]).default("santri"),
  pesan: z.string().trim().min(1, "Isi pesan wajib diisi"),
  tujuan: z.string().trim().max(100).optional().default("Semua"),
  tujuan1: z.string().trim().max(100).optional().default(""),
});

export async function GET(request: Request) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const target = searchParams.get("target") === "guru" ? "guru" : "santri";

  if (target === "guru") {
    const rows = await db.select().from(infoGuru).orderBy(desc(infoGuru.id)).limit(50);
    return NextResponse.json({ ok: true, data: rows });
  }

  const rows = await db.select().from(info).orderBy(desc(info.id)).limit(50);
  return NextResponse.json({ ok: true, data: rows });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = infoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  const { target, pesan, tujuan, tujuan1 } = parsed.data;
  if (target === "guru") {
    await db.insert(infoGuru).values({
      pesan,
      tujuan,
      tujuan1,
      tanggal: sql`NOW()` as unknown as string,
    });
    return NextResponse.json({ ok: true, message: "Pengumuman guru berhasil disimpan." });
  }

  await db.insert(info).values({
    pesan,
    tujuan,
    tujuan1,
    tanggal: sql`NOW()` as unknown as string,
  });
  return NextResponse.json({ ok: true, message: "Pengumuman santri berhasil disimpan." });
}

export async function DELETE(request: Request) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const target = searchParams.get("target") === "guru" ? "guru" : "santri";
  const id = Number(searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ ok: false, message: "ID tidak valid" }, { status: 400 });
  }

  if (target === "guru") {
    await db.delete(infoGuru).where(eq(infoGuru.id, id));
  } else {
    await db.delete(info).where(eq(info.id, id));
  }
  return NextResponse.json({ ok: true, message: "Pengumuman dihapus." });
}
