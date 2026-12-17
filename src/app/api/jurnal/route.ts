import { NextResponse } from "next/server";
import { and, asc, desc, eq, gte, lte, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  jurnalKos,
  jurnalPembangunan,
  jurnalUmum,
  posBayar,
  tahunAjaran,
} from "@/db/schema";
import { requireApiSession } from "@/lib/api-auth";
import type { UserRole } from "@/lib/roles";

type JurnalType = "umum" | "pmb" | "kos";

const ROLE_MAP: Record<JurnalType, UserRole[]> = {
  umum: ["admin"],
  pmb: ["admin", "pembangunan"],
  kos: ["admin", "kosmakan"],
};

const jurnalSchema = z.object({
  type: z.enum(["umum", "pmb", "kos"]),
  idPosBayar: z.coerce.number().int().positive("Pos bayar wajib dipilih"),
  idThnAjaran: z.coerce.number().int().positive("Tahun ajaran wajib dipilih"),
  tgl: z.string().trim().min(10).max(10),
  ket: z.string().trim().min(1, "Keterangan wajib diisi").max(255),
  kategori: z.string().trim().max(255).optional().default(""),
  penerimaan: z.coerce.number().min(0).default(0),
  pengeluaran: z.coerce.number().min(0).default(0),
});

function getTable(type: JurnalType) {
  if (type === "pmb") return jurnalPembangunan;
  if (type === "kos") return jurnalKos;
  return jurnalUmum;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawType = searchParams.get("type");
  const type: JurnalType =
    rawType === "pmb" ? "pmb" : rawType === "kos" ? "kos" : "umum";

  const auth = await requireApiSession(ROLE_MAP[type]);
  if ("error" in auth) return auth.error;

  const idTahun = searchParams.get("tahun");
  const tglDari = searchParams.get("dari");
  const tglSampai = searchParams.get("sampai");
  const table = getTable(type);

  const conds: SQL[] = [];
  if (idTahun && idTahun !== "all") {
    const tid = Number(idTahun);
    if (Number.isInteger(tid) && tid > 0) conds.push(eq(table.idThnAjaran, tid));
  }
  if (tglDari) conds.push(gte(table.tgl, tglDari));
  if (tglSampai) conds.push(lte(table.tgl, tglSampai));

  const whereClause = conds.length > 0 ? and(...conds) : undefined;

  const [rows, summaryRows, posRows, tahunRows] = await Promise.all([
    db
      .select({
        id: table.id,
        idPosBayar: table.idPosBayar,
        nmPosBayar: posBayar.nmPosBayar,
        idThnAjaran: table.idThnAjaran,
        nmTahunAjaran: tahunAjaran.nmTahunAjaran,
        tgl: table.tgl,
        ket: table.ket,
        kategori: table.kategori,
        penerimaan: table.penerimaan,
        pengeluaran: table.pengeluaran,
      })
      .from(table)
      .leftJoin(posBayar, eq(table.idPosBayar, posBayar.idPosBayar))
      .leftJoin(tahunAjaran, eq(table.idThnAjaran, tahunAjaran.idTahunAjaran))
      .where(whereClause)
      .orderBy(desc(table.tgl), desc(table.id))
      .limit(200),
    db
      .select({
        totalMasuk: sql<number>`COALESCE(SUM(${table.penerimaan}), 0)`,
        totalKeluar: sql<number>`COALESCE(SUM(${table.pengeluaran}), 0)`,
      })
      .from(table)
      .where(whereClause),
    db
      .select({ idPosBayar: posBayar.idPosBayar, nmPosBayar: posBayar.nmPosBayar })
      .from(posBayar)
      .orderBy(asc(posBayar.idPosBayar)),
    db
      .select({
        idTahunAjaran: tahunAjaran.idTahunAjaran,
        nmTahunAjaran: tahunAjaran.nmTahunAjaran,
        aktif: tahunAjaran.aktif,
      })
      .from(tahunAjaran)
      .orderBy(desc(tahunAjaran.nmTahunAjaran)),
  ]);

  const totalMasuk = Number(summaryRows[0]?.totalMasuk ?? 0);
  const totalKeluar = Number(summaryRows[0]?.totalKeluar ?? 0);

  return NextResponse.json({
    ok: true,
    data: rows,
    posList: posRows,
    tahunList: tahunRows,
    summary: {
      totalMasuk,
      totalKeluar,
      saldo: totalMasuk - totalKeluar,
    },
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = jurnalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const auth = await requireApiSession(ROLE_MAP[d.type]);
  if ("error" in auth) return auth.error;

  if (d.penerimaan <= 0 && d.pengeluaran <= 0) {
    return NextResponse.json(
      { ok: false, message: "Isi nominal penerimaan atau pengeluaran." },
      { status: 400 }
    );
  }

  if (d.type === "umum") {
    await db.insert(jurnalUmum).values({
      idPosBayar: d.idPosBayar,
      idThnAjaran: d.idThnAjaran,
      tgl: d.tgl,
      ket: d.ket.slice(0, 100),
      kategori: d.kategori,
      penerimaan: d.penerimaan,
      pengeluaran: d.pengeluaran,
    });
  } else if (d.type === "pmb") {
    await db.insert(jurnalPembangunan).values({
      idPosBayar: d.idPosBayar,
      idThnAjaran: d.idThnAjaran,
      tgl: d.tgl,
      ket: d.ket.slice(0, 255),
      kategori: d.kategori,
      penerimaan: d.penerimaan,
      pengeluaran: d.pengeluaran,
    });
  } else {
    await db.insert(jurnalKos).values({
      idPosBayar: d.idPosBayar,
      idThnAjaran: d.idThnAjaran,
      tgl: d.tgl,
      ket: d.ket.slice(0, 100),
      kategori: d.kategori,
      penerimaan: d.penerimaan,
      pengeluaran: d.pengeluaran,
    });
  }

  return NextResponse.json({ ok: true, message: "Catatan jurnal berhasil disimpan." });
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = jurnalSchema.extend({ id: z.coerce.number().int().positive() }).safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const auth = await requireApiSession(ROLE_MAP[d.type]);
  if ("error" in auth) return auth.error;

  const table = getTable(d.type);
  await db
    .update(table)
    .set({
      idPosBayar: d.idPosBayar,
      idThnAjaran: d.idThnAjaran,
      tgl: d.tgl,
      ket: d.type === "pmb" ? d.ket.slice(0, 255) : d.ket.slice(0, 100),
      kategori: d.kategori,
      penerimaan: d.penerimaan,
      pengeluaran: d.pengeluaran,
    })
    .where(eq(table.id, d.id));

  return NextResponse.json({ ok: true, message: "Catatan jurnal diperbarui." });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawType = searchParams.get("type");
  const type: JurnalType =
    rawType === "pmb" ? "pmb" : rawType === "kos" ? "kos" : "umum";

  const auth = await requireApiSession(ROLE_MAP[type]);
  if ("error" in auth) return auth.error;

  const id = Number(searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ ok: false, message: "ID jurnal tidak valid" }, { status: 400 });
  }

  const table = getTable(type);
  await db.delete(table).where(eq(table.id, id));
  return NextResponse.json({ ok: true, message: "Catatan jurnal dihapus." });
}
