import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import {
  getAlumniReport,
  getHistoriPembayaranReport,
  getKondisiKeuangan,
  getPembagianSpp,
  getPembayaranPerBulan,
  getPembayaranPerKelas,
  getPembayaranPerPos,
  getRekapHarian,
  getRekapJurnalReport,
  getRekapTabunganReport,
  getTagihanSantriReport,
  type ReportKind,
} from "@/lib/laporan-queries";
import type { UserRole } from "@/lib/roles";

const REPORT_ACL: Record<ReportKind, UserRole[]> = {
  rekap_harian: ["admin", "pembayaran"],
  kondisi_keuangan: ["admin"],
  pembagian_spp: ["admin"],
  per_pos: ["admin"],
  per_kelas: ["admin", "pembayaran"],
  per_bulan: ["admin", "pembayaran"],
  tagihan_santri: ["admin", "pembayaran"],
  histori_pembayaran: ["admin", "pembayaran"],
  jurnal_umum: ["admin"],
  jurnal_pmb: ["admin", "pembangunan"],
  jurnal_kos: ["admin", "kosmakan"],
  tabungan: ["admin", "tabungan"],
  alumni: ["admin"],
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const report = (searchParams.get("report") ?? "kondisi_keuangan") as ReportKind;
  if (!(report in REPORT_ACL)) {
    return NextResponse.json({ ok: false, message: "Jenis laporan tidak dikenal." }, { status: 400 });
  }

  const auth = await requireApiSession(REPORT_ACL[report]);
  if ("error" in auth) return auth.error;

  const today = new Date().toISOString().slice(0, 10);
  const firstOfMonth = `${today.slice(0, 8)}01`;
  const tgl1 = searchParams.get("tgl1") || firstOfMonth;
  const tgl2 = searchParams.get("tgl2") || today;
  const tahunRaw = searchParams.get("tahun");
  const idTahun =
    tahunRaw && tahunRaw !== "all" && Number.isInteger(Number(tahunRaw))
      ? Number(tahunRaw)
      : null;
  const kelasRaw = searchParams.get("kelas");
  const idKelas =
    kelasRaw && kelasRaw !== "all" && Number.isInteger(Number(kelasRaw))
      ? Number(kelasRaw)
      : null;
  const triwulanRaw = searchParams.get("triwulan");
  const triwulan =
    triwulanRaw && triwulanRaw !== "all" && Number.isInteger(Number(triwulanRaw))
      ? Number(triwulanRaw)
      : null;
  const ketFilter = searchParams.get("ket");

  const wb = new ExcelJS.Workbook();
  wb.creator = "IB Tebuireng 4";
  const ws = wb.addWorksheet("Laporan");

  const styleHeader = (row: ExcelJS.Row) => {
    row.font = { bold: true };
    row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2F4EA" } };
  };

  if (report === "kondisi_keuangan") {
    const data = await getKondisiKeuangan();
    ws.addRow(["REKAPITULASI KONDISI KEUANGAN"]).font = { bold: true, size: 13 };
    styleHeader(ws.addRow(["No", "Uraian", "Pemasukan", "Pengeluaran"]));
    data.items.forEach((it, i) => ws.addRow([i + 1, it.uraian, it.masuk, it.keluar]));
    ws.addRow(["", "Total Pemasukan & Pengeluaran", data.totalPemasukan, data.totalPengeluaran]).font = {
      bold: true,
    };
    ws.addRow(["", "Saldo Bersih", data.saldoBersih, ""]).font = { bold: true };
    ws.addRow(["", "Saldo Tabungan Santri", data.saldoTabungan, ""]);
    ws.addRow(["", "Sisa Hutang Toko", data.sisaHutangToko, ""]);
  } else if (report === "rekap_harian") {
    const data = await getRekapHarian(tgl1, tgl2);
    ws.addRow([`REKAPITULASI HARIAN (${tgl1} s/d ${tgl2})`]).font = { bold: true, size: 13 };
    styleHeader(ws.addRow(["Jenis", "Uraian / Pembayaran", "Tahun Ajaran / Tgl", "Nominal"]));
    data.pemasukan.forEach((p) =>
      ws.addRow(["Pemasukan", p.nama, p.tahunAjaran, p.jumlah])
    );
    data.pengeluaran.forEach((p) =>
      ws.addRow(["Pengeluaran", p.ket, p.tgl, p.jumlah])
    );
    ws.addRow(["", "Total Pemasukan", "", data.totalPemasukan]).font = { bold: true };
    ws.addRow(["", "Total Pengeluaran", "", data.totalPengeluaran]).font = { bold: true };
    ws.addRow(["", "Saldo Periode", "", data.saldo]).font = { bold: true };
  } else if (report === "pembagian_spp") {
    const data = await getPembagianSpp(idTahun, tgl1, tgl2);
    ws.addRow([`PEMBAGIAN SPP (${tgl1} s/d ${tgl2})`]).font = { bold: true, size: 13 };
    styleHeader(
      ws.addRow([
        "No",
        "Kelas",
        "Total SPP Masuk",
        "Makan (56.25%)",
        "Administrasi (28.75%)",
        "Pembangunan (12.5%)",
        "Pengajian (2.5%)",
      ])
    );
    data.rows.forEach((r, i) =>
      ws.addRow([i + 1, r.nmKelas, r.jumlah, r.makan, r.administrasi, r.pembangunan, r.pengajian])
    );
    ws.addRow([
      "",
      "TOTAL",
      data.totals.jumlah,
      data.totals.makan,
      data.totals.administrasi,
      data.totals.pembangunan,
      data.totals.pengajian,
    ]).font = { bold: true };
  } else if (report === "per_pos") {
    const data = await getPembayaranPerPos(idTahun);
    ws.addRow(["REKAP PEMBAYARAN PER POS & JENIS BAYAR"]).font = { bold: true, size: 13 };
    styleHeader(
      ws.addRow(["Pos Bayar", "Jenis Bayar", "Tipe", "Tahun Ajaran", "Total Tagihan", "Total Masuk", "Sisa"])
    );
    data.rows.forEach((r) =>
      ws.addRow([
        r.nmPosBayar,
        r.nmJenisBayar,
        r.tipeBayar,
        r.nmTahunAjaran,
        r.totalTagihan,
        r.totalMasuk,
        r.sisaTunggakan,
      ])
    );
  } else if (report === "per_kelas") {
    const data = await getPembayaranPerKelas(idTahun, idKelas);
    ws.addRow(["LAPORAN PEMBAYARAN PER KELAS"]).font = { bold: true, size: 13 };
    styleHeader(
      ws.addRow([
        "No",
        "Kelas",
        "Tagihan Bulanan",
        "Masuk Bulanan",
        "Tagihan Bebas",
        "Masuk Bebas",
        "Total Tagihan",
        "Total Masuk",
        "Sisa",
        "Capaian (%)",
      ])
    );
    data.rows.forEach((r, i) =>
      ws.addRow([
        i + 1,
        r.nmKelas,
        r.tagihanBulanan,
        r.masukBulanan,
        r.tagihanBebas,
        r.masukBebas,
        r.totalTagihan,
        r.totalMasuk,
        r.sisa,
        `${r.persen}%`,
      ])
    );
    ws.addRow(["", "TOTAL", "", "", "", "", data.totalTagihan, data.totalMasuk, data.totalSisa, ""]).font =
      { bold: true };
  } else if (report === "per_bulan") {
    const data = await getPembayaranPerBulan(idTahun, idKelas, ketFilter);
    ws.addRow(["LAPORAN PEMBAYARAN BULANAN PER BULAN"]).font = { bold: true, size: 13 };
    styleHeader(
      ws.addRow(["No", "Bulan", "Item Tagihan", "Item Lunas", "Nominal Tagihan", "Nominal Masuk", "Sisa"])
    );
    data.rows.forEach((r, i) =>
      ws.addRow([
        i + 1,
        r.nmBulan,
        r.totalTagihanItem,
        r.itemLunas,
        r.nominalTagihan,
        r.nominalLunas,
        r.sisaTagihan,
      ])
    );
    ws.addRow(["", "TOTAL", "", "", data.totalTagihan, data.totalLunas, data.totalSisa]).font = {
      bold: true,
    };
  } else if (report === "tagihan_santri") {
    const data = await getTagihanSantriReport(idTahun, idKelas, triwulan);
    ws.addRow(["LAPORAN TAGIHAN / TUNGGAKAN SANTRI"]).font = { bold: true, size: 13 };
    styleHeader(
      ws.addRow([
        "No",
        "NIS",
        "Nama Santri",
        "Kelas",
        "Nama Wali",
        "No HP Wali",
        "Tunggakan Bulanan",
        "Tunggakan Bebas",
        "Total Tunggakan",
      ])
    );
    data.rows.forEach((r, i) =>
      ws.addRow([
        i + 1,
        r.nisSiswa,
        r.nmSiswa,
        r.nmKelas,
        r.nmOrtu,
        r.noHpOrtu,
        r.tunggakanBulanan,
        r.tunggakanBebas,
        r.totalTunggakan,
      ])
    );
    ws.addRow(["", "", "", "", "", "TOTAL", data.totalBulanan, data.totalBebas, data.totalSemua]).font =
      { bold: true };
  } else if (report === "histori_pembayaran") {
    const data = await getHistoriPembayaranReport(tgl1, tgl2, idKelas);
    ws.addRow([`HISTORI PEMBAYARAN SANTRI (${tgl1} s/d ${tgl2})`]).font = {
      bold: true,
      size: 13,
    };
    styleHeader(
      ws.addRow(["Tanggal", "NIS", "Nama Santri", "Kelas", "Tipe", "Jenis Bayar", "Keterangan", "Cara", "Nominal"])
    );
    data.rows.forEach((r) =>
      ws.addRow([
        r.tanggal,
        r.nisSiswa,
        r.nmSiswa,
        r.nmKelas,
        r.tipe,
        r.nmJenisBayar,
        r.detail,
        r.caraBayar,
        r.nominal,
      ])
    );
    ws.addRow(["", "", "", "", "", "", "", "TOTAL", data.totalNominal]).font = { bold: true };
  } else if (report === "jurnal_umum" || report === "jurnal_pmb" || report === "jurnal_kos") {
    const type = report === "jurnal_pmb" ? "pmb" : report === "jurnal_kos" ? "kos" : "umum";
    const data = await getRekapJurnalReport(type, idTahun, tgl1, tgl2);
    ws.addRow([`LAPORAN ${report.toUpperCase()} (${tgl1} s/d ${tgl2})`]).font = {
      bold: true,
      size: 13,
    };
    styleHeader(ws.addRow(["Tanggal", "Pos Bayar", "Tahun Ajaran", "Keterangan", "Penerimaan", "Pengeluaran"]));
    data.rows.forEach((r) =>
      ws.addRow([r.tgl, r.nmPosBayar, r.nmTahunAjaran, r.ket, r.penerimaan, r.pengeluaran])
    );
    ws.addRow(["", "", "", "TOTAL", data.totalMasuk, data.totalKeluar]).font = { bold: true };
  } else if (report === "tabungan") {
    const data = await getRekapTabunganReport(tgl1, tgl2);
    ws.addRow([`REKAP TABUNGAN SANTRI (${tgl1} s/d ${tgl2})`]).font = { bold: true, size: 13 };
    styleHeader(ws.addRow(["Kode", "Tanggal", "NIS", "Nama Santri", "Kelas", "Debit", "Kredit", "Keterangan"]));
    data.rows.forEach((r) =>
      ws.addRow([
        r.idTransaksi,
        r.tanggal,
        r.nisSiswa,
        r.nmSiswa,
        r.nmKelas,
        r.debit,
        r.kredit,
        r.keterangan,
      ])
    );
    ws.addRow(["", "", "", "", "TOTAL", data.totalDebit, data.totalKredit, ""]).font = { bold: true };
  } else {
    const rows = await getAlumniReport(idKelas);
    ws.addRow(["DATA ALUMNI / SANTRI KELUAR & SISA TAGIHAN"]).font = { bold: true, size: 13 };
    styleHeader(
      ws.addRow([
        "NIS",
        "NISN",
        "Nama",
        "Kelas Terakhir",
        "Status",
        "Tahun Masuk",
        "Nama Wali",
        "No HP Wali",
        "Saldo Tabungan",
        "Sisa Tunggakan",
      ])
    );
    rows.forEach((r) =>
      ws.addRow([
        r.nisSiswa,
        r.nisnSiswa,
        r.nmSiswa,
        r.nmKelas,
        r.statusSiswa,
        r.tahunmasuk,
        r.nmOrtu,
        r.noHpOrtu,
        Number(r.saldo ?? 0),
        Number(r.totalTunggakan ?? 0),
      ])
    );
  }

  ws.eachRow((row) => {
    row.eachCell((cell) => {
      if (typeof cell.value === "string" && /^[=+@\t\r]|^-.+/.test(cell.value)) {
        cell.value = `'${cell.value}`;
      }
    });
  });

  ws.columns.forEach((col) => {
    col.width = 20;
  });

  const buffer = await wb.xlsx.writeBuffer();
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="laporan_${report}_${today}.xlsx"`,
    },
  });
}
