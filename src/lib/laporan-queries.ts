import { asc, desc, sql } from "drizzle-orm";
import { db } from "@/db";
import { identitas, kelasSiswa, posBayar, tahunAjaran } from "@/db/schema";

export type ReportKind =
  | "rekap_harian"
  | "kondisi_keuangan"
  | "pembagian_spp"
  | "per_pos"
  | "per_kelas"
  | "per_bulan"
  | "tagihan_santri"
  | "histori_pembayaran"
  | "jurnal_umum"
  | "jurnal_pmb"
  | "jurnal_kos"
  | "tabungan"
  | "alumni";

export async function getLaporanOptions() {
  const [[idt], tahunList, kelasList, posList, jenisRes] = await Promise.all([
    db.select().from(identitas).limit(1),
    db.select().from(tahunAjaran).orderBy(desc(tahunAjaran.nmTahunAjaran)),
    db.select().from(kelasSiswa).orderBy(asc(kelasSiswa.idKelas)),
    db.select().from(posBayar).orderBy(asc(posBayar.idPosBayar)),
    db.execute(sql`
      SELECT jb.idJenisBayar, jb.nmJenisBayar, jb.tipeBayar, jb.idTahunAjaran, ta.nmTahunAjaran
      FROM jenis_bayar jb
      LEFT JOIN tahun_ajaran ta ON ta.idTahunAjaran = jb.idTahunAjaran
      ORDER BY ta.nmTahunAjaran DESC, jb.idJenisBayar ASC
    `),
  ]);

  return {
    identitas: idt ?? null,
    tahunList,
    kelasList,
    posList,
    jenisList: jenisRes[0] as unknown as Array<{
      idJenisBayar: number;
      nmJenisBayar: string;
      tipeBayar: "bulanan" | "bebas";
      idTahunAjaran: number;
      nmTahunAjaran: string | null;
    }>,
  };
}

export async function getRekapHarian(tgl1: string, tgl2: string) {
  const [bulananRes, cicilRes, bebasRes, pengeluaranRes] = await Promise.all([
    db.execute(sql`
      SELECT jb.idJenisBayar, jb.nmJenisBayar, ta.nmTahunAjaran,
             COALESCE(SUM(tb.jumlahBayar), 0) AS total
      FROM jenis_bayar jb
      LEFT JOIN tahun_ajaran ta ON ta.idTahunAjaran = jb.idTahunAjaran
      LEFT JOIN tagihan_bulanan tb
        ON tb.idJenisBayar = jb.idJenisBayar
        AND tb.statusBayar = '1'
        AND DATE(tb.tglBayar) BETWEEN ${tgl1} AND ${tgl2}
      WHERE jb.tipeBayar = 'bulanan'
      GROUP BY jb.idJenisBayar, jb.nmJenisBayar, ta.nmTahunAjaran
      HAVING total > 0
      ORDER BY ta.nmTahunAjaran DESC, jb.idJenisBayar ASC
    `),
    db.execute(sql`
      SELECT jb.idJenisBayar, jb.nmJenisBayar, ta.nmTahunAjaran,
             COALESCE(SUM(tbb.jumlahBayar), 0) AS total
      FROM jenis_bayar jb
      LEFT JOIN tahun_ajaran ta ON ta.idTahunAjaran = jb.idTahunAjaran
      INNER JOIN tagihan_bulanan_bayar tbb
        ON tbb.idJenisBayar = jb.idJenisBayar
        AND tbb.tglBayar BETWEEN ${tgl1} AND ${tgl2}
      INNER JOIN tagihan_bulanan tb ON tb.idTagihanBulanan = tbb.idTagihanBulanan
      WHERE tb.statusBayar = '0'
      GROUP BY jb.idJenisBayar, jb.nmJenisBayar, ta.nmTahunAjaran
      HAVING total > 0
    `),
    db.execute(sql`
      SELECT jb.idJenisBayar, jb.nmJenisBayar, ta.nmTahunAjaran,
             COALESCE(SUM(tbb.jumlahBayar), 0) AS total
      FROM jenis_bayar jb
      LEFT JOIN tahun_ajaran ta ON ta.idTahunAjaran = jb.idTahunAjaran
      INNER JOIN tagihan_bebas tb ON tb.idJenisBayar = jb.idJenisBayar
      INNER JOIN tagihan_bebas_bayar tbb
        ON tbb.idTagihanBebas = tb.idTagihanBebas
        AND DATE(tbb.tglBayar) BETWEEN ${tgl1} AND ${tgl2}
      WHERE tb.statusBayar <> '0'
      GROUP BY jb.idJenisBayar, jb.nmJenisBayar, ta.nmTahunAjaran
      HAVING total > 0
      ORDER BY ta.nmTahunAjaran DESC, jb.idJenisBayar ASC
    `),
    db.execute(sql`
      SELECT id, tgl, ket, kategori, pengeluaran
      FROM jurnal_umum
      WHERE pengeluaran > 0 AND DATE(tgl) BETWEEN ${tgl1} AND ${tgl2}
      ORDER BY tgl ASC, id ASC
    `),
  ]);

  const pemasukanMap = new Map<
    number,
    { idJenisBayar: number; nama: string; tahunAjaran: string; jumlah: number }
  >();

  for (const row of [
    ...(bulananRes[0] as unknown as Array<Record<string, unknown>>),
    ...(cicilRes[0] as unknown as Array<Record<string, unknown>>),
    ...(bebasRes[0] as unknown as Array<Record<string, unknown>>),
  ]) {
    const id = Number(row.idJenisBayar);
    const prev = pemasukanMap.get(id);
    const val = Number(row.total ?? 0);
    if (prev) {
      prev.jumlah += val;
    } else {
      pemasukanMap.set(id, {
        idJenisBayar: id,
        nama: String(row.nmJenisBayar ?? "-"),
        tahunAjaran: String(row.nmTahunAjaran ?? "-"),
        jumlah: val,
      });
    }
  }

  const pemasukan = Array.from(pemasukanMap.values());
  const pengeluaran = (pengeluaranRes[0] as unknown as Array<Record<string, unknown>>).map(
    (r) => ({
      id: Number(r.id),
      tgl: String(r.tgl ?? "-"),
      ket: String(r.ket ?? "-"),
      kategori: String(r.kategori ?? "-"),
      jumlah: Number(r.pengeluaran ?? 0),
    })
  );

  const totalPemasukan = pemasukan.reduce((s, x) => s + x.jumlah, 0);
  const totalPengeluaran = pengeluaran.reduce((s, x) => s + x.jumlah, 0);

  return {
    tgl1,
    tgl2,
    pemasukan,
    pengeluaran,
    totalPemasukan,
    totalPengeluaran,
    saldo: totalPemasukan - totalPengeluaran,
  };
}

export async function getKondisiKeuangan() {
  const [bulRes, cicilRes, bebasRes, juRes, pmbRes, kosRes, tabRes, hutRes] = await Promise.all([
    db.execute(sql`SELECT COALESCE(SUM(jumlahBayar), 0) AS total FROM tagihan_bulanan WHERE statusBayar = '1'`),
    db.execute(sql`SELECT COALESCE(SUM(tbb.jumlahBayar), 0) AS total FROM tagihan_bulanan tb INNER JOIN tagihan_bulanan_bayar tbb ON tb.idTagihanBulanan = tbb.idTagihanBulanan WHERE tb.statusBayar = '0'`),
    db.execute(sql`SELECT COALESCE(SUM(jumlahBayar), 0) AS total FROM tagihan_bebas_bayar`),
    db.execute(sql`SELECT COALESCE(SUM(penerimaan), 0) AS masuk, COALESCE(SUM(pengeluaran), 0) AS keluar FROM jurnal_umum`),
    db.execute(sql`SELECT COALESCE(SUM(penerimaan), 0) AS masuk, COALESCE(SUM(pengeluaran), 0) AS keluar FROM jurnal_pembangunan`),
    db.execute(sql`SELECT COALESCE(SUM(penerimaan), 0) AS masuk, COALESCE(SUM(pengeluaran), 0) AS keluar FROM jurnal_kos`),
    db.execute(sql`SELECT COALESCE(SUM(debit), 0) AS debit, COALESCE(SUM(kredit), 0) AS kredit FROM transaksi`),
    db.execute(sql`SELECT COALESCE(SUM(sisa), 0) AS sisa FROM hutangtoko`),
  ]);

  const scalar = (res: unknown, key: string) =>
    Number(((res as unknown[][])[0]?.[0] as Record<string, unknown> | undefined)?.[key] ?? 0);

  const bulananLunas = scalar(bulRes, "total");
  const bulananCicil = scalar(cicilRes, "total");
  const bebasBayar = scalar(bebasRes, "total");
  const juMasuk = scalar(juRes, "masuk");
  const juKeluar = scalar(juRes, "keluar");
  const pmbMasuk = scalar(pmbRes, "masuk");
  const pmbKeluar = scalar(pmbRes, "keluar");
  const kosMasuk = scalar(kosRes, "masuk");
  const kosKeluar = scalar(kosRes, "keluar");
  const tabSaldo = scalar(tabRes, "debit") - scalar(tabRes, "kredit");
  const hutangSisa = scalar(hutRes, "sisa");

  const items = [
    { uraian: "Pembayaran Bulanan Lunas", masuk: bulananLunas, keluar: 0 },
    { uraian: "Cicilan Pembayaran Bulanan", masuk: bulananCicil, keluar: 0 },
    { uraian: "Pembayaran Bebas / Angsuran", masuk: bebasBayar, keluar: 0 },
    { uraian: "Jurnal Umum", masuk: juMasuk, keluar: juKeluar },
    { uraian: "Jurnal Pembangunan (PMB)", masuk: pmbMasuk, keluar: pmbKeluar },
    { uraian: "Jurnal Kos / Makan", masuk: kosMasuk, keluar: kosKeluar },
  ];

  const totalPemasukan = items.reduce((s, x) => s + x.masuk, 0);
  const totalPengeluaran = items.reduce((s, x) => s + x.keluar, 0);

  return {
    items,
    totalPemasukan,
    totalPengeluaran,
    saldoBersih: totalPemasukan - totalPengeluaran,
    saldoTabungan: tabSaldo,
    sisaHutangToko: hutangSisa,
  };
}

export async function getPembagianSpp(idTahunAjaran: number | null, tgl1: string, tgl2: string) {
  const [lunasRes, cicilRes] = await Promise.all([
    db.execute(sql`
      SELECT k.idKelas, k.nmKelas, COALESCE(SUM(tb.jumlahBayar), 0) AS total
      FROM tagihan_bulanan tb
      INNER JOIN jenis_bayar jb ON jb.idJenisBayar = tb.idJenisBayar
      INNER JOIN kelas_siswa k ON k.idKelas = tb.idKelas
      WHERE tb.statusBayar = '1'
        AND DATE(tb.tglBayar) BETWEEN ${tgl1} AND ${tgl2}
        ${idTahunAjaran ? sql`AND jb.idTahunAjaran = ${idTahunAjaran}` : sql``}
      GROUP BY k.idKelas, k.nmKelas
      ORDER BY k.idKelas ASC
    `),
    db.execute(sql`
      SELECT k.idKelas, k.nmKelas, COALESCE(SUM(tbb.jumlahBayar), 0) AS total
      FROM tagihan_bulanan_bayar tbb
      INNER JOIN tagihan_bulanan tb ON tb.idTagihanBulanan = tbb.idTagihanBulanan
      INNER JOIN jenis_bayar jb ON jb.idJenisBayar = tbb.idJenisBayar
      INNER JOIN kelas_siswa k ON k.idKelas = tb.idKelas
      WHERE tb.statusBayar = '0'
        AND DATE(tbb.tglBayar) BETWEEN ${tgl1} AND ${tgl2}
        ${idTahunAjaran ? sql`AND jb.idTahunAjaran = ${idTahunAjaran}` : sql``}
      GROUP BY k.idKelas, k.nmKelas
      ORDER BY k.idKelas ASC
    `),
  ]);

  const map = new Map<number, { idKelas: number; nmKelas: string; jumlah: number }>();
  for (const row of [
    ...(lunasRes[0] as unknown as Array<Record<string, unknown>>),
    ...(cicilRes[0] as unknown as Array<Record<string, unknown>>),
  ]) {
    const idKelas = Number(row.idKelas);
    const val = Number(row.total ?? 0);
    const prev = map.get(idKelas);
    if (prev) prev.jumlah += val;
    else map.set(idKelas, { idKelas, nmKelas: String(row.nmKelas ?? "-"), jumlah: val });
  }

  // Exact split from legacy cetak_rekap_pembagian_spp.php: 56.25% / 28.75% / 12.50% / 2.50%
  const rows = Array.from(map.values()).map((r) => ({
    ...r,
    makan: Math.round(r.jumlah * 0.5625),
    administrasi: Math.round(r.jumlah * 0.2875),
    pembangunan: Math.round(r.jumlah * 0.125),
    pengajian: Math.round(r.jumlah * 0.025),
  }));

  return {
    tgl1,
    tgl2,
    rows,
    totals: rows.reduce(
      (acc, r) => ({
        jumlah: acc.jumlah + r.jumlah,
        makan: acc.makan + r.makan,
        administrasi: acc.administrasi + r.administrasi,
        pembangunan: acc.pembangunan + r.pembangunan,
        pengajian: acc.pengajian + r.pengajian,
      }),
      { jumlah: 0, makan: 0, administrasi: 0, pembangunan: 0, pengajian: 0 }
    ),
  };
}

export async function getPembayaranPerPos(idTahunAjaran: number | null) {
  const [bulRes, bebRes] = await Promise.all([
    db.execute(sql`
      SELECT pb.idPosBayar, pb.nmPosBayar, jb.idJenisBayar, jb.nmJenisBayar, jb.tipeBayar,
             ta.nmTahunAjaran,
             COALESCE(SUM(tb.jumlahBayar), 0) AS totalTagihan,
             COALESCE(SUM(CASE WHEN tb.statusBayar = '1' THEN tb.jumlahBayar ELSE 0 END), 0) AS totalMasuk
      FROM jenis_bayar jb
      INNER JOIN pos_bayar pb ON pb.idPosBayar = jb.idPosBayar
      LEFT JOIN tahun_ajaran ta ON ta.idTahunAjaran = jb.idTahunAjaran
      LEFT JOIN tagihan_bulanan tb ON tb.idJenisBayar = jb.idJenisBayar
      WHERE jb.tipeBayar = 'bulanan'
        ${idTahunAjaran ? sql`AND jb.idTahunAjaran = ${idTahunAjaran}` : sql``}
      GROUP BY pb.idPosBayar, pb.nmPosBayar, jb.idJenisBayar, jb.nmJenisBayar, jb.tipeBayar, ta.nmTahunAjaran
      ORDER BY pb.idPosBayar ASC, jb.idJenisBayar ASC
    `),
    db.execute(sql`
      SELECT pb.idPosBayar, pb.nmPosBayar, jb.idJenisBayar, jb.nmJenisBayar, jb.tipeBayar,
             ta.nmTahunAjaran,
             COALESCE(SUM(tb.totalTagihan), 0) AS totalTagihan,
             COALESCE(SUM((SELECT COALESCE(SUM(tbb.jumlahBayar), 0) FROM tagihan_bebas_bayar tbb WHERE tbb.idTagihanBebas = tb.idTagihanBebas)), 0) AS totalMasuk
      FROM jenis_bayar jb
      INNER JOIN pos_bayar pb ON pb.idPosBayar = jb.idPosBayar
      LEFT JOIN tahun_ajaran ta ON ta.idTahunAjaran = jb.idTahunAjaran
      LEFT JOIN tagihan_bebas tb ON tb.idJenisBayar = jb.idJenisBayar
      WHERE jb.tipeBayar = 'bebas'
        ${idTahunAjaran ? sql`AND jb.idTahunAjaran = ${idTahunAjaran}` : sql``}
      GROUP BY pb.idPosBayar, pb.nmPosBayar, jb.idJenisBayar, jb.nmJenisBayar, jb.tipeBayar, ta.nmTahunAjaran
      ORDER BY pb.idPosBayar ASC, jb.idJenisBayar ASC
    `),
  ]);

  const rows = [
    ...(bulRes[0] as unknown as Array<Record<string, unknown>>),
    ...(bebRes[0] as unknown as Array<Record<string, unknown>>),
  ].map((r) => {
    const tag = Number(r.totalTagihan ?? 0);
    const msk = Number(r.totalMasuk ?? 0);
    return {
      idJenisBayar: Number(r.idJenisBayar),
      nmPosBayar: String(r.nmPosBayar ?? "-"),
      nmJenisBayar: String(r.nmJenisBayar ?? "-"),
      tipeBayar: String(r.tipeBayar ?? "bulanan"),
      nmTahunAjaran: String(r.nmTahunAjaran ?? "-"),
      totalTagihan: tag,
      totalMasuk: msk,
      sisaTunggakan: Math.max(0, tag - msk),
    };
  });

  return {
    rows,
    totalTagihan: rows.reduce((s, r) => s + r.totalTagihan, 0),
    totalMasuk: rows.reduce((s, r) => s + r.totalMasuk, 0),
    totalSisa: rows.reduce((s, r) => s + r.sisaTunggakan, 0),
  };
}

export async function getRekapJurnalReport(
  type: "umum" | "pmb" | "kos",
  idTahunAjaran: number | null,
  tgl1: string,
  tgl2: string
) {
  const tableName =
    type === "pmb"
      ? sql.raw("jurnal_pembangunan")
      : type === "kos"
      ? sql.raw("jurnal_kos")
      : sql.raw("jurnal_umum");

  const res = await db.execute(sql`
    SELECT j.id, j.tgl, j.ket, j.kategori, j.penerimaan, j.pengeluaran,
           pb.nmPosBayar, ta.nmTahunAjaran
    FROM ${tableName} j
    LEFT JOIN pos_bayar pb ON pb.idPosBayar = j.idPosBayar
    LEFT JOIN tahun_ajaran ta ON ta.idTahunAjaran = j.idThnAjaran
    WHERE DATE(j.tgl) BETWEEN ${tgl1} AND ${tgl2}
      ${idTahunAjaran ? sql`AND j.idThnAjaran = ${idTahunAjaran}` : sql``}
    ORDER BY j.tgl ASC, j.id ASC
  `);

  const rows = (res[0] as unknown as Array<Record<string, unknown>>).map((r) => ({
    id: Number(r.id),
    tgl: String(r.tgl ?? "-"),
    nmPosBayar: String(r.nmPosBayar ?? "-"),
    nmTahunAjaran: String(r.nmTahunAjaran ?? "-"),
    ket: String(r.ket ?? "-"),
    kategori: String(r.kategori ?? "-"),
    penerimaan: Number(r.penerimaan ?? 0),
    pengeluaran: Number(r.pengeluaran ?? 0),
  }));

  const totalMasuk = rows.reduce((s, r) => s + r.penerimaan, 0);
  const totalKeluar = rows.reduce((s, r) => s + r.pengeluaran, 0);
  return { tgl1, tgl2, rows, totalMasuk, totalKeluar, saldo: totalMasuk - totalKeluar };
}

export async function getRekapTabunganReport(tgl1: string, tgl2: string) {
  const res = await db.execute(sql`
    SELECT t.id_transaksi AS idTransaksi, t.tanggal, t.debit, t.kredit, t.keterangan,
           s.nisSiswa, s.nmSiswa, k.nmKelas
    FROM transaksi t
    LEFT JOIN siswa s ON CAST(s.idSiswa AS CHAR) = t.idSiswa
    LEFT JOIN kelas_siswa k ON k.idKelas = s.idKelas
    WHERE t.tanggal BETWEEN ${tgl1} AND ${tgl2}
    ORDER BY t.tanggal ASC, t.id_transaksi ASC
  `);

  const rows = (res[0] as unknown as Array<Record<string, unknown>>).map((r) => ({
    idTransaksi: String(r.idTransaksi),
    tanggal: String(r.tanggal),
    nisSiswa: String(r.nisSiswa ?? "-"),
    nmSiswa: String(r.nmSiswa ?? "-"),
    nmKelas: String(r.nmKelas ?? "-"),
    debit: Number(r.debit ?? 0),
    kredit: Number(r.kredit ?? 0),
    keterangan: String(r.keterangan ?? "-"),
  }));

  const totalDebit = rows.reduce((s, r) => s + r.debit, 0);
  const totalKredit = rows.reduce((s, r) => s + r.kredit, 0);
  return { tgl1, tgl2, rows, totalDebit, totalKredit, saldo: totalDebit - totalKredit };
}

export async function getAlumniReport(idKelas: number | null) {
  const res = await db.execute(sql`
    SELECT s.idSiswa, s.nisSiswa, s.nisnSiswa, s.nmSiswa, s.jkSiswa, s.statusSiswa,
           s.nmOrtu, s.noHpOrtu, s.tahunmasuk, k.nmKelas, s.saldo,
           COALESCE((
             SELECT SUM(tb.jumlahBayar)
             FROM tagihan_bulanan tb
             WHERE tb.idSiswa = s.idSiswa AND tb.statusBayar = '0'
           ), 0) AS tunggakanBulanan,
           COALESCE((
             SELECT SUM(GREATEST(0, tb2.totalTagihan - COALESCE((
               SELECT SUM(tbb.jumlahBayar) FROM tagihan_bebas_bayar tbb WHERE tbb.idTagihanBebas = tb2.idTagihanBebas
             ), 0)))
             FROM tagihan_bebas tb2
             WHERE tb2.idSiswa = s.idSiswa AND tb2.statusBayar <> '2'
           ), 0) AS tunggakanBebas
    FROM siswa s
    LEFT JOIN kelas_siswa k ON k.idKelas = s.idKelas
    WHERE s.statusSiswa IN ('Lulus', 'Pindah')
      ${idKelas ? sql`AND s.idKelas = ${idKelas}` : sql``}
    ORDER BY s.tahunmasuk DESC, s.nmSiswa ASC
    LIMIT 500
  `);
  return (res[0] as unknown as Array<Record<string, unknown>>).map((r): Record<string, unknown> => {
    const bul = Number(r.tunggakanBulanan ?? 0);
    const beb = Number(r.tunggakanBebas ?? 0);
    return {
      ...r,
      tunggakanBulanan: bul,
      tunggakanBebas: beb,
      totalTunggakan: bul + beb,
    };
  });
}

export async function getPembayaranPerKelas(
  idTahunAjaran: number | null,
  idKelas: number | null
) {
  const [bulRes, bebRes] = await Promise.all([
    db.execute(sql`
      SELECT k.idKelas, k.nmKelas,
             COALESCE(SUM(tb.jumlahBayar), 0) AS tagihanBulanan,
             COALESCE(SUM(CASE WHEN tb.statusBayar = '1' THEN tb.jumlahBayar ELSE 0 END), 0) AS masukBulanan
      FROM kelas_siswa k
      LEFT JOIN tagihan_bulanan tb ON tb.idKelas = k.idKelas
      LEFT JOIN jenis_bayar jb ON jb.idJenisBayar = tb.idJenisBayar
        ${idTahunAjaran ? sql`AND jb.idTahunAjaran = ${idTahunAjaran}` : sql``}
      WHERE (jb.idJenisBayar IS NOT NULL OR tb.idTagihanBulanan IS NULL)
        ${idKelas ? sql`AND k.idKelas = ${idKelas}` : sql``}
      GROUP BY k.idKelas, k.nmKelas
      ORDER BY k.idKelas ASC
    `),
    db.execute(sql`
      SELECT k.idKelas, k.nmKelas,
             COALESCE(SUM(tb.totalTagihan), 0) AS tagihanBebas,
             COALESCE(SUM((
               SELECT COALESCE(SUM(tbb.jumlahBayar), 0)
               FROM tagihan_bebas_bayar tbb WHERE tbb.idTagihanBebas = tb.idTagihanBebas
             )), 0) AS masukBebas
      FROM kelas_siswa k
      LEFT JOIN tagihan_bebas tb ON tb.idKelas = k.idKelas
      LEFT JOIN jenis_bayar jb ON jb.idJenisBayar = tb.idJenisBayar
        ${idTahunAjaran ? sql`AND jb.idTahunAjaran = ${idTahunAjaran}` : sql``}
      WHERE (jb.idJenisBayar IS NOT NULL OR tb.idTagihanBebas IS NULL)
        ${idKelas ? sql`AND k.idKelas = ${idKelas}` : sql``}
      GROUP BY k.idKelas, k.nmKelas
      ORDER BY k.idKelas ASC
    `),
  ]);

  const map = new Map<
    number,
    {
      idKelas: number;
      nmKelas: string;
      tagihanBulanan: number;
      masukBulanan: number;
      tagihanBebas: number;
      masukBebas: number;
    }
  >();

  for (const r of bulRes[0] as unknown as Array<Record<string, unknown>>) {
    const id = Number(r.idKelas);
    map.set(id, {
      idKelas: id,
      nmKelas: String(r.nmKelas ?? "-"),
      tagihanBulanan: Number(r.tagihanBulanan ?? 0),
      masukBulanan: Number(r.masukBulanan ?? 0),
      tagihanBebas: 0,
      masukBebas: 0,
    });
  }
  for (const r of bebRes[0] as unknown as Array<Record<string, unknown>>) {
    const id = Number(r.idKelas);
    const prev = map.get(id) ?? {
      idKelas: id,
      nmKelas: String(r.nmKelas ?? "-"),
      tagihanBulanan: 0,
      masukBulanan: 0,
      tagihanBebas: 0,
      masukBebas: 0,
    };
    prev.tagihanBebas = Number(r.tagihanBebas ?? 0);
    prev.masukBebas = Number(r.masukBebas ?? 0);
    map.set(id, prev);
  }

  const rows = Array.from(map.values()).map((r) => {
    const totalTagihan = r.tagihanBulanan + r.tagihanBebas;
    const totalMasuk = r.masukBulanan + r.masukBebas;
    const sisa = Math.max(0, totalTagihan - totalMasuk);
    const persen = totalTagihan > 0 ? Math.round((totalMasuk / totalTagihan) * 100) : 0;
    return { ...r, totalTagihan, totalMasuk, sisa, persen };
  });

  return {
    rows,
    totalTagihan: rows.reduce((s, r) => s + r.totalTagihan, 0),
    totalMasuk: rows.reduce((s, r) => s + r.totalMasuk, 0),
    totalSisa: rows.reduce((s, r) => s + r.sisa, 0),
  };
}

export async function getPembayaranPerBulan(
  idTahunAjaran: number | null,
  idKelas: number | null,
  ketFilter?: string | null
) {
  const ket = (ketFilter ?? "").trim();
  const res = await db.execute(sql`
    SELECT b.idBulan, b.nmBulan, b.urutan,
           COUNT(tb.idTagihanBulanan) AS totalTagihanItem,
           SUM(CASE WHEN tb.statusBayar = '1' THEN 1 ELSE 0 END) AS itemLunas,
           COALESCE(SUM(tb.jumlahBayar), 0) AS nominalTagihan,
           COALESCE(SUM(CASE WHEN tb.statusBayar = '1' THEN tb.jumlahBayar ELSE 0 END), 0) AS nominalLunas
    FROM bulan b
    LEFT JOIN tagihan_bulanan tb ON tb.idBulan = b.idBulan
      ${idKelas ? sql`AND tb.idKelas = ${idKelas}` : sql``}
    LEFT JOIN jenis_bayar jb ON jb.idJenisBayar = tb.idJenisBayar
      ${idTahunAjaran ? sql`AND jb.idTahunAjaran = ${idTahunAjaran}` : sql``}
    LEFT JOIN siswa s ON s.idSiswa = tb.idSiswa
    WHERE 1=1
      ${idTahunAjaran ? sql`AND (jb.idTahunAjaran = ${idTahunAjaran} OR tb.idTagihanBulanan IS NULL)` : sql``}
      ${ket ? sql`AND (s.keterangan LIKE ${`%${ket}%`} OR tb.idTagihanBulanan IS NULL)` : sql``}
    GROUP BY b.idBulan, b.nmBulan, b.urutan
    ORDER BY b.urutan ASC
  `);

  const rows = (res[0] as unknown as Array<Record<string, unknown>>).map((r) => {
    const nominalTagihan = Number(r.nominalTagihan ?? 0);
    const nominalLunas = Number(r.nominalLunas ?? 0);
    return {
      idBulan: String(r.idBulan ?? ""),
      nmBulan: String(r.nmBulan ?? "-"),
      urutan: Number(r.urutan ?? 0),
      totalTagihanItem: Number(r.totalTagihanItem ?? 0),
      itemLunas: Number(r.itemLunas ?? 0),
      nominalTagihan,
      nominalLunas,
      sisaTagihan: Math.max(0, nominalTagihan - nominalLunas),
    };
  });

  return {
    rows,
    totalTagihan: rows.reduce((s, r) => s + r.nominalTagihan, 0),
    totalLunas: rows.reduce((s, r) => s + r.nominalLunas, 0),
    totalSisa: rows.reduce((s, r) => s + r.sisaTagihan, 0),
  };
}

export async function getTagihanSantriReport(
  idTahunAjaran: number | null,
  idKelas: number | null,
  triwulan?: number | null
) {
  const minUrutan =
    triwulan === 1 ? 1 : triwulan === 2 ? 4 : triwulan === 3 ? 7 : triwulan === 4 ? 10 : null;
  const maxUrutan = minUrutan ? minUrutan + 2 : null;

  const res = await db.execute(sql`
    SELECT s.idSiswa, s.nisSiswa, s.nmSiswa, s.nmOrtu, s.noHpOrtu, s.keterangan,
           k.nmKelas,
      COALESCE((
        SELECT SUM(tb.jumlahBayar)
        FROM tagihan_bulanan tb
        INNER JOIN jenis_bayar jb ON jb.idJenisBayar = tb.idJenisBayar
        LEFT JOIN bulan b ON b.idBulan = tb.idBulan
        WHERE tb.idSiswa = s.idSiswa AND tb.statusBayar = '0'
        ${idTahunAjaran ? sql`AND jb.idTahunAjaran = ${idTahunAjaran}` : sql``}
        ${minUrutan && maxUrutan ? sql`AND b.urutan BETWEEN ${minUrutan} AND ${maxUrutan}` : sql``}
      ), 0) AS tunggakanBulanan,
      COALESCE((
        SELECT SUM(GREATEST(0, tb2.totalTagihan - COALESCE((
          SELECT SUM(tbb.jumlahBayar) FROM tagihan_bebas_bayar tbb WHERE tbb.idTagihanBebas = tb2.idTagihanBebas
        ), 0)))
        FROM tagihan_bebas tb2
        INNER JOIN jenis_bayar jb2 ON jb2.idJenisBayar = tb2.idJenisBayar
        WHERE tb2.idSiswa = s.idSiswa AND tb2.statusBayar <> '2'
        ${idTahunAjaran ? sql`AND jb2.idTahunAjaran = ${idTahunAjaran}` : sql``}
      ), 0) AS tunggakanBebas
    FROM siswa s
    LEFT JOIN kelas_siswa k ON k.idKelas = s.idKelas
    WHERE s.statusSiswa = 'Aktif'
      ${idKelas ? sql`AND s.idKelas = ${idKelas}` : sql``}
    HAVING (tunggakanBulanan + tunggakanBebas) > 0
    ORDER BY k.idKelas ASC, s.nmSiswa ASC
    LIMIT 1000
  `);

  const rows = (res[0] as unknown as Array<Record<string, unknown>>).map((r) => {
    const bul = Number(r.tunggakanBulanan ?? 0);
    const beb = Number(r.tunggakanBebas ?? 0);
    return {
      idSiswa: Number(r.idSiswa),
      nisSiswa: String(r.nisSiswa ?? ""),
      nmSiswa: String(r.nmSiswa ?? ""),
      nmKelas: String(r.nmKelas ?? "-"),
      nmOrtu: String(r.nmOrtu ?? "-"),
      noHpOrtu: String(r.noHpOrtu ?? "-"),
      keterangan: String(r.keterangan ?? ""),
      tunggakanBulanan: bul,
      tunggakanBebas: beb,
      totalTunggakan: bul + beb,
    };
  });

  return {
    rows,
    totalBulanan: rows.reduce((s, r) => s + r.tunggakanBulanan, 0),
    totalBebas: rows.reduce((s, r) => s + r.tunggakanBebas, 0),
    totalSemua: rows.reduce((s, r) => s + r.totalTunggakan, 0),
  };
}

export async function getHistoriPembayaranReport(
  tgl1: string,
  tgl2: string,
  idKelas: number | null
) {
  const [bulRes, bebRes] = await Promise.all([
    db.execute(sql`
      SELECT tb.idTagihanBulanan AS idTx, 'Bulanan' AS tipe,
             DATE(tb.tglBayar) AS tanggal, s.nisSiswa, s.nmSiswa, k.nmKelas,
             jb.nmJenisBayar, b.nmBulan AS detail, tb.caraBayar, tb.jumlahBayar AS nominal
      FROM tagihan_bulanan tb
      INNER JOIN siswa s ON s.idSiswa = tb.idSiswa
      LEFT JOIN kelas_siswa k ON k.idKelas = tb.idKelas
      INNER JOIN jenis_bayar jb ON jb.idJenisBayar = tb.idJenisBayar
      LEFT JOIN bulan b ON b.idBulan = tb.idBulan
      WHERE tb.statusBayar = '1'
        AND DATE(tb.tglBayar) BETWEEN ${tgl1} AND ${tgl2}
        ${idKelas ? sql`AND tb.idKelas = ${idKelas}` : sql``}
      ORDER BY tb.tglBayar DESC
      LIMIT 500
    `),
    db.execute(sql`
      SELECT tbb.idTagihanBebasBayar AS idTx, 'Bebas' AS tipe,
             DATE(tbb.tglBayar) AS tanggal, s.nisSiswa, s.nmSiswa, k.nmKelas,
             jb.nmJenisBayar, tbb.ketBayar AS detail, tbb.caraBayar, tbb.jumlahBayar AS nominal
      FROM tagihan_bebas_bayar tbb
      INNER JOIN tagihan_bebas tb ON tb.idTagihanBebas = tbb.idTagihanBebas
      INNER JOIN siswa s ON s.idSiswa = tb.idSiswa
      LEFT JOIN kelas_siswa k ON k.idKelas = tb.idKelas
      INNER JOIN jenis_bayar jb ON jb.idJenisBayar = tb.idJenisBayar
      WHERE DATE(tbb.tglBayar) BETWEEN ${tgl1} AND ${tgl2}
        ${idKelas ? sql`AND tb.idKelas = ${idKelas}` : sql``}
      ORDER BY tbb.tglBayar DESC
      LIMIT 500
    `),
  ]);

  const rows = [
    ...(bulRes[0] as unknown as Array<Record<string, unknown>>),
    ...(bebRes[0] as unknown as Array<Record<string, unknown>>),
  ]
    .map((r) => ({
      idTx: `${String(r.tipe)}-${Number(r.idTx)}`,
      tipe: String(r.tipe),
      tanggal: String(r.tanggal ?? "-"),
      nisSiswa: String(r.nisSiswa ?? ""),
      nmSiswa: String(r.nmSiswa ?? ""),
      nmKelas: String(r.nmKelas ?? "-"),
      nmJenisBayar: String(r.nmJenisBayar ?? "-"),
      detail: String(r.detail ?? "-"),
      caraBayar: String(r.caraBayar ?? "Tunai"),
      nominal: Number(r.nominal ?? 0),
    }))
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));

  const totalTunai = rows
    .filter((r) => r.caraBayar !== "Transfer")
    .reduce((s, r) => s + r.nominal, 0);
  const totalTransfer = rows
    .filter((r) => r.caraBayar === "Transfer")
    .reduce((s, r) => s + r.nominal, 0);

  return {
    tgl1,
    tgl2,
    rows,
    totalTunai,
    totalTransfer,
    totalNominal: totalTunai + totalTransfer,
  };
}

export async function getSlipBulanan(idSiswa: number, idJenisBayar: number) {
  const [[idt], studentRes, rowsRes] = await Promise.all([
    db.select().from(identitas).limit(1),
    db.execute(sql`
      SELECT s.idSiswa, s.nisSiswa, s.nisnSiswa, s.nmSiswa, k.nmKelas
      FROM siswa s
      LEFT JOIN kelas_siswa k ON k.idKelas = s.idKelas
      WHERE s.idSiswa = ${idSiswa} LIMIT 1
    `),
    db.execute(sql`
      SELECT tb.idTagihanBulanan, b.nmBulan, b.urutan, tb.jumlahBayar, tb.tglBayar,
             tb.statusBayar, tb.caraBayar, jb.nmJenisBayar, ta.nmTahunAjaran
      FROM tagihan_bulanan tb
      INNER JOIN jenis_bayar jb ON jb.idJenisBayar = tb.idJenisBayar
      LEFT JOIN tahun_ajaran ta ON ta.idTahunAjaran = jb.idTahunAjaran
      LEFT JOIN bulan b ON b.idBulan = tb.idBulan
      WHERE tb.idSiswa = ${idSiswa} AND tb.idJenisBayar = ${idJenisBayar}
      ORDER BY b.urutan ASC
    `),
  ]);
  const student = (studentRes[0] as unknown as Array<Record<string, unknown>>)[0] ?? null;
  const rows = rowsRes[0] as unknown as Array<Record<string, unknown>>;
  return { identitas: idt ?? null, student, rows };
}

export async function getSlipBebas(idTagihanBebas: number) {
  const [[idt], infoRes, bayarRes] = await Promise.all([
    db.select().from(identitas).limit(1),
    db.execute(sql`
      SELECT tb.idTagihanBebas, tb.idSiswa, tb.totalTagihan, tb.statusBayar,
             s.nisSiswa, s.nisnSiswa, s.nmSiswa, k.nmKelas,
             jb.nmJenisBayar, ta.nmTahunAjaran
      FROM tagihan_bebas tb
      INNER JOIN siswa s ON s.idSiswa = tb.idSiswa
      LEFT JOIN kelas_siswa k ON k.idKelas = tb.idKelas
      INNER JOIN jenis_bayar jb ON jb.idJenisBayar = tb.idJenisBayar
      LEFT JOIN tahun_ajaran ta ON ta.idTahunAjaran = jb.idTahunAjaran
      WHERE tb.idTagihanBebas = ${idTagihanBebas} LIMIT 1
    `),
    db.execute(sql`
      SELECT idTagihanBebasBayar, tglBayar, jumlahBayar, ketBayar, caraBayar
      FROM tagihan_bebas_bayar
      WHERE idTagihanBebas = ${idTagihanBebas}
      ORDER BY idTagihanBebasBayar ASC
    `),
  ]);
  const info = (infoRes[0] as unknown as Array<Record<string, unknown>>)[0] ?? null;
  const history = bayarRes[0] as unknown as Array<Record<string, unknown>>;
  return { identitas: idt ?? null, info, history };
}
