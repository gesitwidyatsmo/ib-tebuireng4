import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import {
  getAlumniReport,
  getHistoriPembayaranReport,
  getKondisiKeuangan,
  getLaporanOptions,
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
  const mode = searchParams.get("mode");

  if (mode === "options") {
    const auth = await requireApiSession(["admin", "pembayaran", "pembangunan", "kosmakan", "tabungan"]);
    if ("error" in auth) return auth.error;
    const options = await getLaporanOptions();
    return NextResponse.json({ ok: true, ...options });
  }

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

  switch (report) {
    case "rekap_harian":
      return NextResponse.json({ ok: true, data: await getRekapHarian(tgl1, tgl2) });
    case "kondisi_keuangan":
      return NextResponse.json({ ok: true, data: await getKondisiKeuangan() });
    case "pembagian_spp":
      return NextResponse.json({ ok: true, data: await getPembagianSpp(idTahun, tgl1, tgl2) });
    case "per_pos":
      return NextResponse.json({ ok: true, data: await getPembayaranPerPos(idTahun) });
    case "per_kelas":
      return NextResponse.json({ ok: true, data: await getPembayaranPerKelas(idTahun, idKelas) });
    case "per_bulan":
      return NextResponse.json({
        ok: true,
        data: await getPembayaranPerBulan(idTahun, idKelas, ketFilter),
      });
    case "tagihan_santri":
      return NextResponse.json({
        ok: true,
        data: await getTagihanSantriReport(idTahun, idKelas, triwulan),
      });
    case "histori_pembayaran":
      return NextResponse.json({
        ok: true,
        data: await getHistoriPembayaranReport(tgl1, tgl2, idKelas),
      });
    case "jurnal_umum":
      return NextResponse.json({
        ok: true,
        data: await getRekapJurnalReport("umum", idTahun, tgl1, tgl2),
      });
    case "jurnal_pmb":
      return NextResponse.json({
        ok: true,
        data: await getRekapJurnalReport("pmb", idTahun, tgl1, tgl2),
      });
    case "jurnal_kos":
      return NextResponse.json({
        ok: true,
        data: await getRekapJurnalReport("kos", idTahun, tgl1, tgl2),
      });
    case "tabungan":
      return NextResponse.json({ ok: true, data: await getRekapTabunganReport(tgl1, tgl2) });
    case "alumni":
      return NextResponse.json({ ok: true, data: await getAlumniReport(idKelas) });
  }
}
