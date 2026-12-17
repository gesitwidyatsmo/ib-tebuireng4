import { NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { info, kelasSiswa, siswa, tahunAjaran, transaksi } from "@/db/schema";
import { requireApiSession } from "@/lib/api-auth";
import { hashPassword, verifyPassword } from "@/lib/auth";

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Password lama wajib diisi"),
  newPassword: z.string().min(4, "Password baru minimal 4 karakter").max(100),
});

export async function GET(request: Request) {
  const auth = await requireApiSession(["santri", "admin"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const requestedId = Number(searchParams.get("idSiswa"));
  const targetIdSiswa =
    auth.session.role === "admin" && Number.isInteger(requestedId) && requestedId > 0
      ? requestedId
      : auth.session.idSiswa ?? 0;

  if (!targetIdSiswa) {
    return NextResponse.json(
      { ok: false, message: "ID santri tidak tersedia pada sesi ini." },
      { status: 400 }
    );
  }

  const idTahunParam = searchParams.get("tahun");
  const tahunFilter =
    idTahunParam && idTahunParam !== "all" ? Number(idTahunParam) : null;

  const [
    [profil],
    bulananRes,
    bebasRes,
    tabunganRows,
    infoRows,
    tahunRows,
  ] = await Promise.all([
    db
      .select({
        idSiswa: siswa.idSiswa,
        nisSiswa: siswa.nisSiswa,
        nisnSiswa: siswa.nisnSiswa,
        nmSiswa: siswa.nmSiswa,
        jkSiswa: siswa.jkSiswa,
        agamaSiswa: siswa.agamaSiswa,
        nmKelas: kelasSiswa.nmKelas,
        statusSiswa: siswa.statusSiswa,
        nmOrtu: siswa.nmOrtu,
        alamatOrtu: siswa.alamatOrtu,
        noHpOrtu: siswa.noHpOrtu,
        noHpSiswa: siswa.noHpSiswa,
        pekerjaanortu: siswa.pekerjaanortu,
        tahunmasuk: siswa.tahunmasuk,
        saldo: siswa.saldo,
        foto: siswa.foto,
        namaPembinaKamar: siswa.namaPembinaKamar,
        nohpPembinaKamar: siswa.nohpPembinaKamar,
        namaPembinaAsrama: siswa.namaPembinaAsrama,
        nohpPembinaAsrama: siswa.nohpPembinaAsrama,
      })
      .from(siswa)
      .leftJoin(kelasSiswa, eq(siswa.idKelas, kelasSiswa.idKelas))
      .where(eq(siswa.idSiswa, targetIdSiswa))
      .limit(1),
    db.execute(sql`
      SELECT tb.idTagihanBulanan, tb.idJenisBayar, jb.nmJenisBayar, pb.nmPosBayar,
             ta.idTahunAjaran, ta.nmTahunAjaran, b.nmBulan, b.urutan,
             tb.jumlahBayar, tb.tglBayar, tb.statusBayar, tb.caraBayar,
             tb.foto_bukti1 AS fotoBukti1, tb.keterangan,
             COALESCE((SELECT SUM(tbb.jumlahBayar) FROM tagihan_bulanan_bayar tbb WHERE tbb.idTagihanBulanan = tb.idTagihanBulanan), 0) AS totalCicilan
      FROM tagihan_bulanan tb
      INNER JOIN jenis_bayar jb ON jb.idJenisBayar = tb.idJenisBayar
      LEFT JOIN pos_bayar pb ON pb.idPosBayar = jb.idPosBayar
      LEFT JOIN tahun_ajaran ta ON ta.idTahunAjaran = jb.idTahunAjaran
      LEFT JOIN bulan b ON b.idBulan = tb.idBulan
      WHERE tb.idSiswa = ${targetIdSiswa}
      ${tahunFilter ? sql`AND jb.idTahunAjaran = ${tahunFilter}` : sql``}
      ORDER BY ta.nmTahunAjaran DESC, jb.idJenisBayar ASC, b.urutan ASC
    `),
    db.execute(sql`
      SELECT tb.idTagihanBebas, tb.idJenisBayar, jb.nmJenisBayar, pb.nmPosBayar,
             ta.idTahunAjaran, ta.nmTahunAjaran, tb.totalTagihan, tb.statusBayar,
             tb.foto_bukti1 AS fotoBukti1, tb.keterangan,
             COALESCE((SELECT SUM(tbb.jumlahBayar) FROM tagihan_bebas_bayar tbb WHERE tbb.idTagihanBebas = tb.idTagihanBebas), 0) AS totalDibayar
      FROM tagihan_bebas tb
      INNER JOIN jenis_bayar jb ON jb.idJenisBayar = tb.idJenisBayar
      LEFT JOIN pos_bayar pb ON pb.idPosBayar = jb.idPosBayar
      LEFT JOIN tahun_ajaran ta ON ta.idTahunAjaran = jb.idTahunAjaran
      WHERE tb.idSiswa = ${targetIdSiswa}
      ${tahunFilter ? sql`AND jb.idTahunAjaran = ${tahunFilter}` : sql``}
      ORDER BY ta.nmTahunAjaran DESC, jb.idJenisBayar ASC
    `),
    db
      .select()
      .from(transaksi)
      .where(eq(transaksi.idSiswa, String(targetIdSiswa)))
      .orderBy(desc(transaksi.tanggal), desc(transaksi.idTransaksi))
      .limit(100),
    db.select().from(info).orderBy(desc(info.id)).limit(10),
    db
      .select({
        idTahunAjaran: tahunAjaran.idTahunAjaran,
        nmTahunAjaran: tahunAjaran.nmTahunAjaran,
        aktif: tahunAjaran.aktif,
      })
      .from(tahunAjaran)
      .orderBy(desc(tahunAjaran.nmTahunAjaran)),
  ]);

  return NextResponse.json({
    ok: true,
    profil: profil ?? null,
    bulanan: bulananRes[0],
    bebas: bebasRes[0],
    tabungan: tabunganRows,
    info: infoRows,
    tahunList: tahunRows,
  });
}

export async function PATCH(request: Request) {
  const auth = await requireApiSession(["santri"]);
  if ("error" in auth) return auth.error;

  const idSiswa = auth.session.idSiswa;
  if (!idSiswa) {
    return NextResponse.json({ ok: false, message: "Sesi santri tidak valid" }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = passwordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  const [student] = await db
    .select({ idSiswa: siswa.idSiswa, password: siswa.password })
    .from(siswa)
    .where(eq(siswa.idSiswa, idSiswa))
    .limit(1);

  if (!student || !(await verifyPassword(parsed.data.currentPassword, student.password, "santri"))) {
    return NextResponse.json(
      { ok: false, message: "Password lama tidak sesuai." },
      { status: 400 }
    );
  }

  const nextHash = await hashPassword(parsed.data.newPassword);
  await db
    .update(siswa)
    .set({ password: nextHash })
    .where(eq(siswa.idSiswa, idSiswa));

  return NextResponse.json({ ok: true, message: "Password santri berhasil diperbarui." });
}
