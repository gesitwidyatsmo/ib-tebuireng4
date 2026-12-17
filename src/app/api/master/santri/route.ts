import { NextResponse } from "next/server";
import { and, asc, eq, like, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { kelasSiswa, siswa } from "@/db/schema";
import { isForeignKeyError, requireApiSession } from "@/lib/api-auth";
import { hashPassword } from "@/lib/auth";

const STATUS_OPTIONS = ["Aktif", "Non Aktif", "Pindah", "Drop Out", "Lulus"] as const;

const santriBaseSchema = z.object({
  nisSiswa: z.string().trim().min(1, "NIS wajib diisi").max(25),
  nisnSiswa: z.string().trim().max(25).optional().default(""),
  nmSiswa: z.string().trim().min(1, "Nama santri wajib diisi").max(100),
  jkSiswa: z.string().trim().max(15).optional().default("L"),
  agamaSiswa: z.string().trim().max(15).optional().default("Islam"),
  idKelas: z.coerce.number().int().positive("Kelas wajib dipilih"),
  statusSiswa: z.enum(STATUS_OPTIONS).optional().default("Aktif"),
  password: z.string().max(200).optional().default(""),
  nmOrtu: z.string().trim().max(40).optional().default(""),
  alamatOrtu: z.string().trim().max(100).optional().default(""),
  noHpOrtu: z.string().trim().max(30).optional().default(""),
  noHpSiswa: z.string().trim().max(30).optional().default(""),
  pekerjaanortu: z.string().trim().max(200).optional().default(""),
  tahunmasuk: z.string().trim().max(4).optional().default(""),
  keterangan: z.string().trim().max(25).optional().default(""),
  namaPembinaKamar: z.string().trim().max(200).optional().default(""),
  nohpPembinaKamar: z.string().trim().max(50).optional().default(""),
  namaPembinaAsrama: z.string().trim().max(200).optional().default(""),
  nohpPembinaAsrama: z.string().trim().max(50).optional().default(""),
});

const patchSantriSchema = santriBaseSchema.extend({
  idSiswa: z.coerce.number().int().positive(),
});

export async function GET(request: Request) {
  const auth = await requireApiSession(["admin", "masterdata", "pembayaran", "tabungan"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  const idKelasParam = searchParams.get("idKelas");
  const statusParam = searchParams.get("statusSiswa");
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const limit = Math.min(200, Math.max(10, Number(searchParams.get("limit") ?? "25") || 25));
  const offset = (page - 1) * limit;

  const conditions: SQL[] = [];
  if (q) {
    const pattern = `%${q}%`;
    const cond = or(
      like(siswa.nisSiswa, pattern),
      like(siswa.nisnSiswa, pattern),
      like(siswa.nmSiswa, pattern),
      like(siswa.nmOrtu, pattern)
    );
    if (cond) conditions.push(cond);
  }
  if (idKelasParam && idKelasParam !== "all") {
    const kid = Number(idKelasParam);
    if (Number.isInteger(kid) && kid > 0) {
      conditions.push(eq(siswa.idKelas, kid));
    }
  }
  if (statusParam && statusParam !== "all") {
    if ((STATUS_OPTIONS as readonly string[]).includes(statusParam)) {
      conditions.push(
        eq(siswa.statusSiswa, statusParam as (typeof STATUS_OPTIONS)[number])
      );
    }
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [countRows, rows] = await Promise.all([
    db
      .select({ count: sql<number>`COUNT(*)` })
      .from(siswa)
      .where(whereClause),
    db
      .select({
        idSiswa: siswa.idSiswa,
        nisSiswa: siswa.nisSiswa,
        nisnSiswa: siswa.nisnSiswa,
        nmSiswa: siswa.nmSiswa,
        jkSiswa: siswa.jkSiswa,
        agamaSiswa: siswa.agamaSiswa,
        idKelas: siswa.idKelas,
        nmKelas: kelasSiswa.nmKelas,
        statusSiswa: siswa.statusSiswa,
        nmOrtu: siswa.nmOrtu,
        alamatOrtu: siswa.alamatOrtu,
        noHpOrtu: siswa.noHpOrtu,
        noHpSiswa: siswa.noHpSiswa,
        pekerjaanortu: siswa.pekerjaanortu,
        tahunmasuk: siswa.tahunmasuk,
        keterangan: siswa.keterangan,
        saldo: siswa.saldo,
        foto: siswa.foto,
        namaPembinaKamar: siswa.namaPembinaKamar,
        nohpPembinaKamar: siswa.nohpPembinaKamar,
        namaPembinaAsrama: siswa.namaPembinaAsrama,
        nohpPembinaAsrama: siswa.nohpPembinaAsrama,
      })
      .from(siswa)
      .leftJoin(kelasSiswa, eq(siswa.idKelas, kelasSiswa.idKelas))
      .where(whereClause)
      .orderBy(asc(siswa.nmSiswa))
      .limit(limit)
      .offset(offset),
  ]);

  const total = Number(countRows[0]?.count ?? 0);

  return NextResponse.json({
    ok: true,
    data: rows,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["admin", "masterdata"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = santriBaseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const [existing] = await db
    .select({ idSiswa: siswa.idSiswa })
    .from(siswa)
    .where(eq(siswa.nisSiswa, d.nisSiswa))
    .limit(1);

  if (existing) {
    return NextResponse.json(
      { ok: false, message: `NIS ${d.nisSiswa} sudah terdaftar.` },
      { status: 409 }
    );
  }

  const hashedPassword = await hashPassword(d.password || d.nisSiswa);

  await db.insert(siswa).values({
    nisSiswa: d.nisSiswa,
    nisnSiswa: d.nisnSiswa,
    nmSiswa: d.nmSiswa,
    jkSiswa: d.jkSiswa,
    agamaSiswa: d.agamaSiswa,
    idKelas: d.idKelas,
    statusSiswa: d.statusSiswa,
    password: hashedPassword,
    nmOrtu: d.nmOrtu,
    alamatOrtu: d.alamatOrtu,
    noHpOrtu: d.noHpOrtu,
    noHpSiswa: d.noHpSiswa,
    pekerjaanortu: d.pekerjaanortu,
    tahunmasuk: d.tahunmasuk,
    keterangan: d.keterangan,
    namaPembinaKamar: d.namaPembinaKamar,
    nohpPembinaKamar: d.nohpPembinaKamar,
    namaPembinaAsrama: d.namaPembinaAsrama,
    nohpPembinaAsrama: d.nohpPembinaAsrama,
    saldo: 0,
    statusGps: "",
    foto: "",
    createdLogin: "1970-01-01 00:00:00",
    createdCookies: "",
  });

  return NextResponse.json({ ok: true, message: "Data santri berhasil ditambahkan." });
}

export async function PATCH(request: Request) {
  const auth = await requireApiSession(["admin", "masterdata"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = patchSantriSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const hashedPassword = d.password ? await hashPassword(d.password) : null;
  await db
    .update(siswa)
    .set({
      nisSiswa: d.nisSiswa,
      nisnSiswa: d.nisnSiswa,
      nmSiswa: d.nmSiswa,
      jkSiswa: d.jkSiswa,
      agamaSiswa: d.agamaSiswa,
      idKelas: d.idKelas,
      statusSiswa: d.statusSiswa,
      ...(hashedPassword ? { password: hashedPassword } : {}),
      nmOrtu: d.nmOrtu,
      alamatOrtu: d.alamatOrtu,
      noHpOrtu: d.noHpOrtu,
      noHpSiswa: d.noHpSiswa,
      pekerjaanortu: d.pekerjaanortu,
      tahunmasuk: d.tahunmasuk,
      keterangan: d.keterangan,
      namaPembinaKamar: d.namaPembinaKamar,
      nohpPembinaKamar: d.nohpPembinaKamar,
      namaPembinaAsrama: d.namaPembinaAsrama,
      nohpPembinaAsrama: d.nohpPembinaAsrama,
    })
    .where(eq(siswa.idSiswa, d.idSiswa));

  return NextResponse.json({ ok: true, message: "Data santri berhasil diperbarui." });
}

export async function DELETE(request: Request) {
  const auth = await requireApiSession(["admin", "masterdata"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ ok: false, message: "ID santri tidak valid" }, { status: 400 });
  }

  try {
    await db.delete(siswa).where(eq(siswa.idSiswa, id));
    return NextResponse.json({ ok: true, message: "Data santri dihapus." });
  } catch (error) {
    if (isForeignKeyError(error)) {
      return NextResponse.json(
        {
          ok: false,
          message: "Santri memiliki riwayat tagihan. Ubah status menjadi Non Aktif / Pindah / Lulus.",
        },
        { status: 409 }
      );
    }
    throw error;
  }
}
