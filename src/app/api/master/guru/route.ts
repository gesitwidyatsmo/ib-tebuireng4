import { NextResponse } from "next/server";
import { asc, eq, like, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { rbGuru, rbPengabdian } from "@/db/schema";
import { requireApiSession } from "@/lib/api-auth";

const guruSchema = z.object({
  type: z.literal("guru").optional().default("guru"),
  nipy: z.coerce.number().int().positive().optional(),
  nama: z.string().trim().min(1, "Nama wajib diisi").max(150),
  jenisKelamin: z.string().trim().max(10).optional().default("L"),
  nuptk: z.string().trim().max(100).optional().default(""),
  tempatLahir: z.string().trim().max(255).optional().default(""),
  tglLahir: z.string().trim().optional().default("1990-01-01"),
  alamat: z.string().trim().max(255).optional().default(""),
  jabatan: z.string().trim().max(150).optional().default(""),
  mataPelajaran: z.string().trim().max(255).optional().default(""),
  statusGuru: z.string().trim().max(25).optional().default("GTY"),
  status: z.string().trim().max(100).optional().default("Sudah Menikah"),
  tahunMasuk: z.string().trim().max(4).optional().default(""),
  nohp: z.string().trim().max(30).optional().default(""),
  tmptMengajarSmp: z.string().trim().max(1).optional().default(""),
  tmptMengajarSma: z.string().trim().max(1).optional().default(""),
  tmptMengajarDiniyah: z.string().trim().max(1).optional().default(""),
});

const pengabdianSchema = z.object({
  type: z.literal("pengabdian"),
  nipy: z.coerce.number().int().positive().optional(),
  nama: z.string().trim().min(1, "Nama wajib diisi").max(150),
  jenisKelamin: z.string().trim().max(10).optional().default("L"),
  tempatLahir: z.string().trim().max(255).optional().default(""),
  tglLahir: z.string().trim().optional().default("1990-01-01"),
  alamat: z.string().trim().max(255).optional().default(""),
  jenisPengabdian: z.string().trim().max(255).optional().default(""),
  tempatPengabdian: z.string().trim().max(255).optional().default(""),
  jabatan: z.string().trim().max(255).optional().default(""),
  statusGuru: z.string().trim().max(25).optional().default("GTTY"),
  status: z.string().trim().max(255).optional().default("Belum Menikah"),
  tahunMasuk: z.string().trim().max(4).optional().default(""),
});

export async function GET(request: Request) {
  const auth = await requireApiSession(["admin", "masterdata"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") === "pengabdian" ? "pengabdian" : "guru";
  const q = (searchParams.get("q") ?? "").trim();

  if (type === "pengabdian") {
    const whereClause = q
      ? or(like(rbPengabdian.nama, `%${q}%`), like(rbPengabdian.jabatan, `%${q}%`))
      : undefined;
    const rows = await db
      .select()
      .from(rbPengabdian)
      .where(whereClause)
      .orderBy(asc(rbPengabdian.nama));
    return NextResponse.json({ ok: true, data: rows });
  }

  const whereClause = q
    ? or(
        like(rbGuru.nama, `%${q}%`),
        like(rbGuru.jabatan, `%${q}%`),
        like(rbGuru.mataPelajaran, `%${q}%`)
      )
    : undefined;
  const rows = await db.select().from(rbGuru).where(whereClause).orderBy(asc(rbGuru.nama));
  return NextResponse.json({ ok: true, data: rows });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["admin", "masterdata"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const type = body?.type === "pengabdian" ? "pengabdian" : "guru";

  if (type === "pengabdian") {
    const parsed = pengabdianSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    let nextNipy = d.nipy;
    if (!nextNipy) {
      const [maxRow] = await db
        .select({ maxId: sql<number>`COALESCE(MAX(nipy), 0)` })
        .from(rbPengabdian);
      nextNipy = Number(maxRow?.maxId ?? 0) + 1;
    } else {
      const [dup] = await db
        .select({ nipy: rbPengabdian.nipy })
        .from(rbPengabdian)
        .where(eq(rbPengabdian.nipy, nextNipy))
        .limit(1);
      if (dup) {
        return NextResponse.json(
          { ok: false, message: `NIPY ${nextNipy} sudah terdaftar.` },
          { status: 409 }
        );
      }
    }

    await db.insert(rbPengabdian).values({
      nipy: nextNipy,
      nama: d.nama,
      jenisKelamin: d.jenisKelamin,
      tempatLahir: d.tempatLahir,
      tglLahir: d.tglLahir || "1990-01-01",
      alamat: d.alamat,
      kelurahan: "",
      kecamatan: "",
      kabupaten: "",
      provinsi: "",
      status: d.status,
      jenisPengabdian: d.jenisPengabdian,
      tempatPengabdian: d.tempatPengabdian,
      jabatan: d.jabatan,
      statusGuru: d.statusGuru,
      tahunMasuk: d.tahunMasuk,
    });
    return NextResponse.json({ ok: true, message: "Data pengabdian ditambahkan." });
  }

  const parsed = guruSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }
  const d = parsed.data;
  let nextNipy = d.nipy;
  if (!nextNipy) {
    const [maxRow] = await db.select({ maxId: sql<number>`COALESCE(MAX(nipy), 0)` }).from(rbGuru);
    nextNipy = Number(maxRow?.maxId ?? 0) + 1;
  } else {
    const [dup] = await db
      .select({ nipy: rbGuru.nipy })
      .from(rbGuru)
      .where(eq(rbGuru.nipy, nextNipy))
      .limit(1);
    if (dup) {
      return NextResponse.json(
        { ok: false, message: `NIPY ${nextNipy} sudah terdaftar.` },
        { status: 409 }
      );
    }
  }

  await db.insert(rbGuru).values({
    nipy: nextNipy,
    nama: d.nama,
    jenisKelamin: d.jenisKelamin,
    nuptk: d.nuptk,
    tempatLahir: d.tempatLahir,
    tglLahir: d.tglLahir || "1990-01-01",
    alamat: d.alamat,
    kelurahan: "",
    kecamatan: "",
    kabupaten: "",
    provinsi: "",
    status: d.status,
    jarakTempuh: 0,
    tmptMengajarSmp: d.tmptMengajarSmp,
    tmptMengajarSma: d.tmptMengajarSma,
    tmptMengajarDiniyah: d.tmptMengajarDiniyah,
    mataPelajaran: d.mataPelajaran,
    jumlahJam: 0,
    jabatan: d.jabatan,
    jabatanLain: "",
    tanggalMasuk: "2020-01-01",
    tahunMasuk: d.tahunMasuk,
    statusGuru: d.statusGuru,
    lulus: "",
    tahunLulus: "",
    jurusan: "",
    alamatPendidikan: "",
    kecamatanPend: "",
    kabupatenPend: "",
    provinsiPend: "",
    nilaiAkhir: 0,
    nohp: d.nohp,
  });

  return NextResponse.json({ ok: true, message: "Data guru ditambahkan." });
}

export async function PATCH(request: Request) {
  const auth = await requireApiSession(["admin", "masterdata"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const type = body?.type === "pengabdian" ? "pengabdian" : "guru";

  if (type === "pengabdian") {
    const parsed = pengabdianSchema.extend({ nipy: z.coerce.number().int().positive() }).safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    await db
      .update(rbPengabdian)
      .set({
        nama: d.nama,
        jenisKelamin: d.jenisKelamin,
        tempatLahir: d.tempatLahir,
        tglLahir: d.tglLahir || "1990-01-01",
        alamat: d.alamat,
        status: d.status,
        jenisPengabdian: d.jenisPengabdian,
        tempatPengabdian: d.tempatPengabdian,
        jabatan: d.jabatan,
        statusGuru: d.statusGuru,
        tahunMasuk: d.tahunMasuk,
      })
      .where(eq(rbPengabdian.nipy, d.nipy));
    return NextResponse.json({ ok: true, message: "Data pengabdian diperbarui." });
  }

  const parsed = guruSchema.extend({ nipy: z.coerce.number().int().positive() }).safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }
  const d = parsed.data;
  await db
    .update(rbGuru)
    .set({
      nama: d.nama,
      jenisKelamin: d.jenisKelamin,
      nuptk: d.nuptk,
      tempatLahir: d.tempatLahir,
      tglLahir: d.tglLahir || "1990-01-01",
      alamat: d.alamat,
      status: d.status,
      tmptMengajarSmp: d.tmptMengajarSmp,
      tmptMengajarSma: d.tmptMengajarSma,
      tmptMengajarDiniyah: d.tmptMengajarDiniyah,
      mataPelajaran: d.mataPelajaran,
      jabatan: d.jabatan,
      tahunMasuk: d.tahunMasuk,
      statusGuru: d.statusGuru,
      nohp: d.nohp,
    })
    .where(eq(rbGuru.nipy, d.nipy));
  return NextResponse.json({ ok: true, message: "Data guru diperbarui." });
}

export async function DELETE(request: Request) {
  const auth = await requireApiSession(["admin", "masterdata"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") === "pengabdian" ? "pengabdian" : "guru";
  const nipy = Number(searchParams.get("nipy"));
  if (!Number.isInteger(nipy) || nipy <= 0) {
    return NextResponse.json({ ok: false, message: "NIPY tidak valid" }, { status: 400 });
  }

  if (type === "pengabdian") {
    await db.delete(rbPengabdian).where(eq(rbPengabdian.nipy, nipy));
    return NextResponse.json({ ok: true, message: "Data pengabdian dihapus." });
  }

  await db.delete(rbGuru).where(eq(rbGuru.nipy, nipy));
  return NextResponse.json({ ok: true, message: "Data guru dihapus." });
}
