import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { kelasSiswa, siswa } from "@/db/schema";
import { requireApiSession } from "@/lib/api-auth";

export async function GET(request: Request) {
  const auth = await requireApiSession(["admin", "pembayaran"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode");

  // Mode 1: Antrean verifikasi bukti transfer
  if (mode === "antrean_bukti") {
    const [bulananRows, bebasRows] = await Promise.all([
      db.execute(sql`
        SELECT tb.idTagihanBulanan AS idTagihan, 'bulanan' AS tipe,
               s.idSiswa, s.nisSiswa, s.nmSiswa, k.nmKelas,
               jb.idJenisBayar, jb.nmJenisBayar, ta.idTahunAjaran, ta.nmTahunAjaran,
               b.nmBulan, tb.jumlahBayar AS nominal, tb.statusBayar,
               tb.foto_bukti1 AS fotoBukti1, tb.foto_bukti2 AS fotoBukti2, tb.foto_bukti3 AS fotoBukti3,
               tb.keterangan
        FROM tagihan_bulanan tb
        INNER JOIN siswa s ON s.idSiswa = tb.idSiswa
        LEFT JOIN kelas_siswa k ON k.idKelas = tb.idKelas
        INNER JOIN jenis_bayar jb ON jb.idJenisBayar = tb.idJenisBayar
        LEFT JOIN tahun_ajaran ta ON ta.idTahunAjaran = jb.idTahunAjaran
        LEFT JOIN bulan b ON b.idBulan = tb.idBulan
        WHERE tb.statusBayar = '0' AND tb.foto_bukti1 IS NOT NULL AND tb.foto_bukti1 <> ''
        ORDER BY tb.idTagihanBulanan DESC
        LIMIT 100
      `),
      db.execute(sql`
        SELECT tb.idTagihanBebas AS idTagihan, 'bebas' AS tipe,
               s.idSiswa, s.nisSiswa, s.nmSiswa, k.nmKelas,
               jb.idJenisBayar, jb.nmJenisBayar, ta.idTahunAjaran, ta.nmTahunAjaran,
               NULL AS nmBulan, tb.totalTagihan AS nominal, tb.statusBayar,
               tb.foto_bukti1 AS fotoBukti1, tb.foto_bukti2 AS fotoBukti2, tb.foto_bukti3 AS fotoBukti3,
               tb.keterangan
        FROM tagihan_bebas tb
        INNER JOIN siswa s ON s.idSiswa = tb.idSiswa
        LEFT JOIN kelas_siswa k ON k.idKelas = tb.idKelas
        INNER JOIN jenis_bayar jb ON jb.idJenisBayar = tb.idJenisBayar
        LEFT JOIN tahun_ajaran ta ON ta.idTahunAjaran = jb.idTahunAjaran
        WHERE tb.statusBayar <> '2' AND tb.foto_bukti1 IS NOT NULL AND tb.foto_bukti1 <> ''
        ORDER BY tb.idTagihanBebas DESC
        LIMIT 100
      `),
    ]);

    return NextResponse.json({
      ok: true,
      bulanan: bulananRows[0],
      bebas: bebasRows[0],
    });
  }

  // Mode 2: Search students for autocomplete
  if (mode === "search_siswa") {
    const q = (searchParams.get("q") ?? "").trim();
    const pattern = `%${q}%`;
    const res = await db.execute(sql`
      SELECT s.idSiswa, s.nisSiswa, s.nisnSiswa, s.nmSiswa, s.statusSiswa, k.nmKelas
      FROM siswa s
      LEFT JOIN kelas_siswa k ON k.idKelas = s.idKelas
      WHERE ${
        q
          ? sql`(s.nisSiswa LIKE ${pattern} OR s.nmSiswa LIKE ${pattern} OR s.nisnSiswa LIKE ${pattern} OR CONCAT_WS(' - ', s.nisSiswa, s.nmSiswa) LIKE ${pattern})`
          : sql`s.statusSiswa = 'Aktif'`
      }
      ORDER BY s.nmSiswa ASC
      LIMIT 80
    `);
    return NextResponse.json({ ok: true, data: res[0] });
  }

  // Mode 3: Full tagihan summary for 1 student
  const idSiswa = Number(searchParams.get("idSiswa"));
  const idTahunParam = searchParams.get("idTahunAjaran");
  if (!Number.isInteger(idSiswa) || idSiswa <= 0) {
    return NextResponse.json({ ok: false, message: "Pilih santri terlebih dahulu." }, { status: 400 });
  }

  const [studentRow] = await db
    .select({
      idSiswa: siswa.idSiswa,
      nisSiswa: siswa.nisSiswa,
      nisnSiswa: siswa.nisnSiswa,
      nmSiswa: siswa.nmSiswa,
      statusSiswa: siswa.statusSiswa,
      nmKelas: kelasSiswa.nmKelas,
      saldo: siswa.saldo,
    })
    .from(siswa)
    .leftJoin(kelasSiswa, eq(siswa.idKelas, kelasSiswa.idKelas))
    .where(eq(siswa.idSiswa, idSiswa))
    .limit(1);

  if (!studentRow) {
    return NextResponse.json({ ok: false, message: "Santri tidak ditemukan." }, { status: 404 });
  }

  const tahunFilter =
    idTahunParam && idTahunParam !== "all" ? Number(idTahunParam) : null;

  const [bulananGroupRes, bebasRes] = await Promise.all([
    db.execute(sql`
      SELECT jb.idJenisBayar, jb.nmJenisBayar, pb.nmPosBayar,
             ta.idTahunAjaran, ta.nmTahunAjaran,
             SUM(tb.jumlahBayar) AS totalTagihan,
             SUM(CASE WHEN tb.statusBayar = '1' THEN tb.jumlahBayar ELSE 0 END) AS totalLunas,
             COUNT(*) AS jumlahBulan,
             SUM(CASE WHEN tb.statusBayar = '1' THEN 1 ELSE 0 END) AS bulanLunas,
             SUM(CASE WHEN tb.statusBayar = '0' AND tb.foto_bukti1 IS NOT NULL AND tb.foto_bukti1 <> '' THEN 1 ELSE 0 END) AS buktiMenunggu
      FROM tagihan_bulanan tb
      INNER JOIN jenis_bayar jb ON jb.idJenisBayar = tb.idJenisBayar
      LEFT JOIN pos_bayar pb ON pb.idPosBayar = jb.idPosBayar
      LEFT JOIN tahun_ajaran ta ON ta.idTahunAjaran = jb.idTahunAjaran
      WHERE tb.idSiswa = ${idSiswa}
      ${tahunFilter ? sql`AND jb.idTahunAjaran = ${tahunFilter}` : sql``}
      GROUP BY jb.idJenisBayar, jb.nmJenisBayar, pb.nmPosBayar, ta.idTahunAjaran, ta.nmTahunAjaran
      ORDER BY ta.nmTahunAjaran DESC, jb.idJenisBayar ASC
    `),
    db.execute(sql`
      SELECT tb.idTagihanBebas, tb.idJenisBayar, jb.nmJenisBayar, pb.nmPosBayar,
             ta.idTahunAjaran, ta.nmTahunAjaran, tb.totalTagihan, tb.statusBayar,
             tb.foto_bukti1 AS fotoBukti1, tb.foto_bukti2 AS fotoBukti2, tb.foto_bukti3 AS fotoBukti3,
             tb.keterangan,
             COALESCE((SELECT SUM(tbb.jumlahBayar) FROM tagihan_bebas_bayar tbb WHERE tbb.idTagihanBebas = tb.idTagihanBebas), 0) AS totalDibayar
      FROM tagihan_bebas tb
      INNER JOIN jenis_bayar jb ON jb.idJenisBayar = tb.idJenisBayar
      LEFT JOIN pos_bayar pb ON pb.idPosBayar = jb.idPosBayar
      LEFT JOIN tahun_ajaran ta ON ta.idTahunAjaran = jb.idTahunAjaran
      WHERE tb.idSiswa = ${idSiswa}
      ${tahunFilter ? sql`AND jb.idTahunAjaran = ${tahunFilter}` : sql``}
      ORDER BY ta.nmTahunAjaran DESC, jb.idJenisBayar ASC
    `),
  ]);

  return NextResponse.json({
    ok: true,
    santri: studentRow,
    bulanan: bulananGroupRes[0],
    bebas: bebasRes[0],
  });
}
