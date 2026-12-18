import { Suspense } from "react";
import Image from "next/image";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { formatRupiah, formatTanggalIndo } from "@/lib/format";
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
import { PrintButton } from "@/components/laporan/PrintButton";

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

const REPORT_TITLES: Record<ReportKind, string> = {
  kondisi_keuangan: "LAPORAN KONDISI KEUANGAN PONDOK",
  rekap_harian: "REKAPITULASI PENERIMAAN & PENGELUARAN",
  pembagian_spp: "REKAPITULASI PEMBAGIAN SPP (56.25% / 28.75% / 12.50% / 2.50%)",
  per_pos: "REKAPITULASI PEMBAYARAN PER POS & JENIS BAYAR",
  per_kelas: "LAPORAN PEMBAYARAN PER KELAS",
  per_bulan: "LAPORAN PEMBAYARAN BULANAN PER BULAN",
  tagihan_santri: "LAPORAN TAGIHAN & TUNGGAKAN SANTRI",
  histori_pembayaran: "HISTORI PEMBAYARAN SANTRI",
  jurnal_umum: "LAPORAN JURNAL KEUANGAN UMUM",
  jurnal_pmb: "LAPORAN JURNAL PEMBANGUNAN (PMB)",
  jurnal_kos: "LAPORAN JURNAL KOS / MAKAN SANTRI",
  tabungan: "REKAPITULASI TRANSAKSI TABUNGAN SANTRI",
  alumni: "LAPORAN DATA ALUMNI, MUTASI & SISA TAGIHAN",
};

function pickParam(val: string | string[] | undefined): string | undefined {
  return Array.isArray(val) ? val[0] : val;
}

async function CetakContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const rawReport = pickParam(sp.report) ?? "kondisi_keuangan";
  if (!(rawReport in REPORT_ACL)) notFound();

  const report = rawReport as ReportKind;
  await requireSession(REPORT_ACL[report]);

  const today = new Date().toISOString().slice(0, 10);
  const firstOfMonth = `${today.slice(0, 8)}01`;
  const tgl1 = pickParam(sp.tgl1) || firstOfMonth;
  const tgl2 = pickParam(sp.tgl2) || today;
  const tahunRaw = pickParam(sp.tahun);
  const idTahun =
    tahunRaw && tahunRaw !== "all" && Number.isInteger(Number(tahunRaw))
      ? Number(tahunRaw)
      : null;
  const kelasRaw = pickParam(sp.kelas);
  const idKelas =
    kelasRaw && kelasRaw !== "all" && Number.isInteger(Number(kelasRaw))
      ? Number(kelasRaw)
      : null;
  const triwulanRaw = pickParam(sp.triwulan);
  const triwulan =
    triwulanRaw && triwulanRaw !== "all" && Number.isInteger(Number(triwulanRaw))
      ? Number(triwulanRaw)
      : null;
  const ketFilter = pickParam(sp.ket) ?? null;

  const options = await getLaporanOptions();
  const idt = options.identitas;
  const tahunLabel =
    idTahun != null
      ? options.tahunList.find((t) => t.idTahunAjaran === idTahun)?.nmTahunAjaran ?? "-"
      : "Semua Tahun Ajaran";
  const kelasLabel =
    idKelas != null
      ? options.kelasList.find((k) => k.idKelas === idKelas)?.nmKelas ?? "-"
      : "Semua Kelas";

  const showPeriod =
    report === "rekap_harian" ||
    report === "histori_pembayaran" ||
    report === "pembagian_spp" ||
    report === "jurnal_umum" ||
    report === "jurnal_pmb" ||
    report === "jurnal_kos" ||
    report === "tabungan";

  const showTahun =
    report === "pembagian_spp" ||
    report === "per_pos" ||
    report === "per_kelas" ||
    report === "per_bulan" ||
    report === "tagihan_santri" ||
    report === "jurnal_umum" ||
    report === "jurnal_pmb" ||
    report === "jurnal_kos";

  return (
    <div className="mx-auto max-w-5xl">
      <PrintButton backHref="/laporan" backLabel="Kembali ke Laporan" />

      <article className="rounded-xl border border-slate-300 bg-white p-6 text-slate-900 shadow-sm print:border-none print:p-0 print:shadow-none">
        {/* Kop Surat */}
        <div className="flex items-center gap-4 border-b-2 border-slate-900 pb-4">
          <Image
            src="/uploads/gambar/logo/logo.png"
            alt={idt?.nmSekolah ?? "Logo"}
            width={64}
            height={64}
            unoptimized
            className="h-16 w-16 shrink-0 object-contain"
          />
          <div className="flex-1 text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
              SISTEM INFORMASI KEUANGAN PESANTREN
            </p>
            <h1 className="text-xl font-bold uppercase tracking-wide text-slate-900">
              {idt?.nmSekolah ?? "TEBUIRENG 4 AL-ISHLAH"}
            </h1>
            <p className="text-xs text-slate-600">
              {[idt?.alamat, idt?.kabupaten, idt?.propinsi].filter(Boolean).join(", ") || "-"}
            </p>
          </div>
          <div className="hidden w-16 sm:block" />
        </div>

        {/* Judul & Filter */}
        <div className="my-5 text-center">
          <h2 className="text-base font-bold uppercase underline underline-offset-4">
            {REPORT_TITLES[report]}
          </h2>
          <div className="mt-1.5 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-slate-600">
            {showPeriod && (
              <span>
                Periode: <strong>{tgl1}</strong> s/d <strong>{tgl2}</strong>
              </span>
            )}
            {showTahun && (
              <span>
                Tahun Ajaran: <strong>{tahunLabel}</strong>
              </span>
            )}
            {report === "alumni" && (
              <span>
                Kelas Terakhir: <strong>{kelasLabel}</strong>
              </span>
            )}
          </div>
        </div>

        {/* Report Body */}
        {report === "kondisi_keuangan" && <KondisiSection />}
        {report === "rekap_harian" && <RekapHarianSection tgl1={tgl1} tgl2={tgl2} />}
        {report === "pembagian_spp" && (
          <PembagianSppSection idTahun={idTahun} tgl1={tgl1} tgl2={tgl2} />
        )}
        {report === "per_pos" && <PerPosSection idTahun={idTahun} />}
        {report === "per_kelas" && <PerKelasSection idTahun={idTahun} idKelas={idKelas} />}
        {report === "per_bulan" && (
          <PerBulanSection idTahun={idTahun} idKelas={idKelas} ketFilter={ketFilter} />
        )}
        {report === "tagihan_santri" && (
          <TagihanSantriSection idTahun={idTahun} idKelas={idKelas} triwulan={triwulan} />
        )}
        {report === "histori_pembayaran" && (
          <HistoriPembayaranSection tgl1={tgl1} tgl2={tgl2} idKelas={idKelas} />
        )}
        {(report === "jurnal_umum" || report === "jurnal_pmb" || report === "jurnal_kos") && (
          <JurnalSection
            type={report === "jurnal_pmb" ? "pmb" : report === "jurnal_kos" ? "kos" : "umum"}
            idTahun={idTahun}
            tgl1={tgl1}
            tgl2={tgl2}
          />
        )}
        {report === "tabungan" && <TabunganSection tgl1={tgl1} tgl2={tgl2} />}
        {report === "alumni" && <AlumniSection idKelas={idKelas} />}

        {/* Tanda Tangan */}
        <div className="mt-10 grid grid-cols-2 gap-8 text-center text-xs">
          <div>
            <p className="text-slate-600">Mengetahui,</p>
            <p className="font-semibold">Kepala Tata Usaha</p>
            <div className="h-16" />
            <p className="font-bold underline">{idt?.nmKaTu || "........................."}</p>
            {idt?.nipKaTu && <p className="text-slate-500">NIP/NIY: {idt.nipKaTu}</p>}
          </div>
          <div>
            <p className="text-slate-600">
              {idt?.kabupaten || "Indramayu"}, {formatTanggalIndo(new Date())}
            </p>
            <p className="font-semibold">Bendahara Pondok</p>
            <div className="h-16" />
            <p className="font-bold underline">{idt?.nmBendahara || "........................."}</p>
            {idt?.nipBendahara && <p className="text-slate-500">NIP/NIY: {idt.nipBendahara}</p>}
          </div>
        </div>
      </article>
    </div>
  );
}

async function KondisiSection() {
  const data = await getKondisiKeuangan();
  return (
    <div className="space-y-4">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100 text-left">
            <th className="border border-slate-300 px-3 py-2">No</th>
            <th className="border border-slate-300 px-3 py-2">Sumber / Kas</th>
            <th className="border border-slate-300 px-3 py-2 text-right">Pemasukan</th>
            <th className="border border-slate-300 px-3 py-2 text-right">Pengeluaran</th>
            <th className="border border-slate-300 px-3 py-2 text-right">Selisih</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((item, idx) => (
            <tr key={item.uraian}>
              <td className="border border-slate-300 px-3 py-1.5 text-center">{idx + 1}</td>
              <td className="border border-slate-300 px-3 py-1.5">{item.uraian}</td>
              <td className="border border-slate-300 px-3 py-1.5 text-right">
                {formatRupiah(item.masuk)}
              </td>
              <td className="border border-slate-300 px-3 py-1.5 text-right">
                {formatRupiah(item.keluar)}
              </td>
              <td className="border border-slate-300 px-3 py-1.5 text-right font-semibold">
                {formatRupiah(item.masuk - item.keluar)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-slate-50 font-bold">
            <td colSpan={2} className="border border-slate-300 px-3 py-2">
              TOTAL KAS OPERASIONAL
            </td>
            <td className="border border-slate-300 px-3 py-2 text-right">
              {formatRupiah(data.totalPemasukan)}
            </td>
            <td className="border border-slate-300 px-3 py-2 text-right">
              {formatRupiah(data.totalPengeluaran)}
            </td>
            <td className="border border-slate-300 px-3 py-2 text-right">
              {formatRupiah(data.saldoBersih)}
            </td>
          </tr>
        </tfoot>
      </table>
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="rounded border border-slate-300 p-3">
          <span className="text-slate-600">Saldo Titipan Tabungan Santri: </span>
          <strong className="font-bold">{formatRupiah(data.saldoTabungan)}</strong>
        </div>
        <div className="rounded border border-slate-300 p-3">
          <span className="text-slate-600">Sisa Piutang / Hutang Toko: </span>
          <strong className="font-bold">{formatRupiah(data.sisaHutangToko)}</strong>
        </div>
      </div>
    </div>
  );
}

async function RekapHarianSection({ tgl1, tgl2 }: { tgl1: string; tgl2: string }) {
  const data = await getRekapHarian(tgl1, tgl2);
  return (
    <div className="space-y-5 text-xs">
      <div>
        <h3 className="mb-2 font-bold uppercase text-slate-800">A. Pemasukan Tagihan Santri</h3>
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-3 py-1.5 text-center">No</th>
              <th className="border border-slate-300 px-3 py-1.5 text-left">Jenis Pembayaran</th>
              <th className="border border-slate-300 px-3 py-1.5 text-left">Tahun Ajaran</th>
              <th className="border border-slate-300 px-3 py-1.5 text-right">Jumlah Masuk</th>
            </tr>
          </thead>
          <tbody>
            {data.pemasukan.length === 0 ? (
              <tr>
                <td colSpan={4} className="border border-slate-300 px-3 py-3 text-center text-slate-500">
                  Tidak ada penerimaan pada periode ini.
                </td>
              </tr>
            ) : (
              data.pemasukan.map((r, i) => (
                <tr key={r.idJenisBayar}>
                  <td className="border border-slate-300 px-3 py-1.5 text-center">{i + 1}</td>
                  <td className="border border-slate-300 px-3 py-1.5">{r.nama}</td>
                  <td className="border border-slate-300 px-3 py-1.5">{r.tahunAjaran}</td>
                  <td className="border border-slate-300 px-3 py-1.5 text-right font-semibold">
                    {formatRupiah(r.jumlah)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50 font-bold">
              <td colSpan={3} className="border border-slate-300 px-3 py-1.5">
                TOTAL PEMASUKAN
              </td>
              <td className="border border-slate-300 px-3 py-1.5 text-right">
                {formatRupiah(data.totalPemasukan)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div>
        <h3 className="mb-2 font-bold uppercase text-slate-800">B. Pengeluaran Jurnal Umum</h3>
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-3 py-1.5 text-center">No</th>
              <th className="border border-slate-300 px-3 py-1.5 text-left">Tanggal</th>
              <th className="border border-slate-300 px-3 py-1.5 text-left">Kategori</th>
              <th className="border border-slate-300 px-3 py-1.5 text-left">Keterangan</th>
              <th className="border border-slate-300 px-3 py-1.5 text-right">Jumlah Keluar</th>
            </tr>
          </thead>
          <tbody>
            {data.pengeluaran.length === 0 ? (
              <tr>
                <td colSpan={5} className="border border-slate-300 px-3 py-3 text-center text-slate-500">
                  Tidak ada pengeluaran pada periode ini.
                </td>
              </tr>
            ) : (
              data.pengeluaran.map((r, i) => (
                <tr key={r.id}>
                  <td className="border border-slate-300 px-3 py-1.5 text-center">{i + 1}</td>
                  <td className="border border-slate-300 px-3 py-1.5">{r.tgl}</td>
                  <td className="border border-slate-300 px-3 py-1.5">{r.kategori}</td>
                  <td className="border border-slate-300 px-3 py-1.5">{r.ket}</td>
                  <td className="border border-slate-300 px-3 py-1.5 text-right font-semibold">
                    {formatRupiah(r.jumlah)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50 font-bold">
              <td colSpan={4} className="border border-slate-300 px-3 py-1.5">
                TOTAL PENGELUARAN
              </td>
              <td className="border border-slate-300 px-3 py-1.5 text-right">
                {formatRupiah(data.totalPengeluaran)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="rounded border border-slate-300 bg-slate-50 p-3 text-right font-bold">
        SALDO BERSIH PERIODE INI: {formatRupiah(data.saldo)}
      </div>
    </div>
  );
}

async function PembagianSppSection({
  idTahun,
  tgl1,
  tgl2,
}: {
  idTahun: number | null;
  tgl1: string;
  tgl2: string;
}) {
  const data = await getPembagianSpp(idTahun, tgl1, tgl2);
  return (
    <table className="w-full border-collapse text-xs">
      <thead>
        <tr className="bg-slate-100">
          <th className="border border-slate-300 px-2 py-1.5 text-center">No</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">Kelas</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Total Masuk</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Makan (56.25%)</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Adm (28.75%)</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">PMB (12.50%)</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Pengajian (2.50%)</th>
        </tr>
      </thead>
      <tbody>
        {data.rows.length === 0 ? (
          <tr>
            <td colSpan={7} className="border border-slate-300 px-3 py-4 text-center text-slate-500">
              Tidak ada data pembagian SPP pada periode ini.
            </td>
          </tr>
        ) : (
          data.rows.map((r, i) => (
            <tr key={r.idKelas}>
              <td className="border border-slate-300 px-2 py-1.5 text-center">{i + 1}</td>
              <td className="border border-slate-300 px-2 py-1.5">{r.nmKelas}</td>
              <td className="border border-slate-300 px-2 py-1.5 text-right font-semibold">
                {formatRupiah(r.jumlah)}
              </td>
              <td className="border border-slate-300 px-2 py-1.5 text-right">{formatRupiah(r.makan)}</td>
              <td className="border border-slate-300 px-2 py-1.5 text-right">
                {formatRupiah(r.administrasi)}
              </td>
              <td className="border border-slate-300 px-2 py-1.5 text-right">
                {formatRupiah(r.pembangunan)}
              </td>
              <td className="border border-slate-300 px-2 py-1.5 text-right">
                {formatRupiah(r.pengajian)}
              </td>
            </tr>
          ))
        )}
      </tbody>
      <tfoot>
        <tr className="bg-slate-50 font-bold">
          <td colSpan={2} className="border border-slate-300 px-2 py-1.5">
            TOTAL
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totals.jumlah)}
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totals.makan)}
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totals.administrasi)}
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totals.pembangunan)}
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totals.pengajian)}
          </td>
        </tr>
      </tfoot>
    </table>
  );
}

async function PerPosSection({ idTahun }: { idTahun: number | null }) {
  const data = await getPembayaranPerPos(idTahun);
  return (
    <table className="w-full border-collapse text-xs">
      <thead>
        <tr className="bg-slate-100">
          <th className="border border-slate-300 px-2 py-1.5 text-center">No</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">Pos Bayar</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">Jenis Pembayaran</th>
          <th className="border border-slate-300 px-2 py-1.5 text-center">Tipe</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Total Tagihan</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Sudah Masuk</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Sisa Tunggakan</th>
        </tr>
      </thead>
      <tbody>
        {data.rows.map((r, i) => (
          <tr key={r.idJenisBayar}>
            <td className="border border-slate-300 px-2 py-1.5 text-center">{i + 1}</td>
            <td className="border border-slate-300 px-2 py-1.5">{r.nmPosBayar}</td>
            <td className="border border-slate-300 px-2 py-1.5">
              {r.nmJenisBayar} ({r.nmTahunAjaran})
            </td>
            <td className="border border-slate-300 px-2 py-1.5 text-center uppercase">{r.tipeBayar}</td>
            <td className="border border-slate-300 px-2 py-1.5 text-right">
              {formatRupiah(r.totalTagihan)}
            </td>
            <td className="border border-slate-300 px-2 py-1.5 text-right">
              {formatRupiah(r.totalMasuk)}
            </td>
            <td className="border border-slate-300 px-2 py-1.5 text-right font-semibold">
              {formatRupiah(r.sisaTunggakan)}
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="bg-slate-50 font-bold">
          <td colSpan={4} className="border border-slate-300 px-2 py-1.5">
            TOTAL
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totalTagihan)}
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totalMasuk)}
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totalSisa)}
          </td>
        </tr>
      </tfoot>
    </table>
  );
}

async function JurnalSection({
  type,
  idTahun,
  tgl1,
  tgl2,
}: {
  type: "umum" | "pmb" | "kos";
  idTahun: number | null;
  tgl1: string;
  tgl2: string;
}) {
  const data = await getRekapJurnalReport(type, idTahun, tgl1, tgl2);
  return (
    <table className="w-full border-collapse text-xs">
      <thead>
        <tr className="bg-slate-100">
          <th className="border border-slate-300 px-2 py-1.5 text-center">No</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">Tanggal</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">Pos / Kategori</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">Keterangan</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Penerimaan</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Pengeluaran</th>
        </tr>
      </thead>
      <tbody>
        {data.rows.length === 0 ? (
          <tr>
            <td colSpan={6} className="border border-slate-300 px-3 py-4 text-center text-slate-500">
              Tidak ada transaksi jurnal pada periode ini.
            </td>
          </tr>
        ) : (
          data.rows.map((r, i) => (
            <tr key={r.id}>
              <td className="border border-slate-300 px-2 py-1.5 text-center">{i + 1}</td>
              <td className="border border-slate-300 px-2 py-1.5">{r.tgl}</td>
              <td className="border border-slate-300 px-2 py-1.5">
                {r.nmPosBayar} / {r.kategori}
              </td>
              <td className="border border-slate-300 px-2 py-1.5">{r.ket}</td>
              <td className="border border-slate-300 px-2 py-1.5 text-right">
                {formatRupiah(r.penerimaan)}
              </td>
              <td className="border border-slate-300 px-2 py-1.5 text-right">
                {formatRupiah(r.pengeluaran)}
              </td>
            </tr>
          ))
        )}
      </tbody>
      <tfoot>
        <tr className="bg-slate-50 font-bold">
          <td colSpan={4} className="border border-slate-300 px-2 py-1.5">
            TOTAL (SALDO: {formatRupiah(data.saldo)})
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totalMasuk)}
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totalKeluar)}
          </td>
        </tr>
      </tfoot>
    </table>
  );
}

async function TabunganSection({ tgl1, tgl2 }: { tgl1: string; tgl2: string }) {
  const data = await getRekapTabunganReport(tgl1, tgl2);
  return (
    <table className="w-full border-collapse text-xs">
      <thead>
        <tr className="bg-slate-100">
          <th className="border border-slate-300 px-2 py-1.5 text-center">No</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">Tanggal</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">NIS / Nama Santri</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">Kelas</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">Keterangan</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Setor (Debit)</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Tarik (Kredit)</th>
        </tr>
      </thead>
      <tbody>
        {data.rows.length === 0 ? (
          <tr>
            <td colSpan={7} className="border border-slate-300 px-3 py-4 text-center text-slate-500">
              Tidak ada mutasi tabungan pada periode ini.
            </td>
          </tr>
        ) : (
          data.rows.map((r, i) => (
            <tr key={r.idTransaksi}>
              <td className="border border-slate-300 px-2 py-1.5 text-center">{i + 1}</td>
              <td className="border border-slate-300 px-2 py-1.5">{r.tanggal}</td>
              <td className="border border-slate-300 px-2 py-1.5">
                {r.nisSiswa} - {r.nmSiswa}
              </td>
              <td className="border border-slate-300 px-2 py-1.5">{r.nmKelas}</td>
              <td className="border border-slate-300 px-2 py-1.5">{r.keterangan}</td>
              <td className="border border-slate-300 px-2 py-1.5 text-right">
                {formatRupiah(r.debit)}
              </td>
              <td className="border border-slate-300 px-2 py-1.5 text-right">
                {formatRupiah(r.kredit)}
              </td>
            </tr>
          ))
        )}
      </tbody>
      <tfoot>
        <tr className="bg-slate-50 font-bold">
          <td colSpan={5} className="border border-slate-300 px-2 py-1.5">
            TOTAL MUTASI (SELISIH: {formatRupiah(data.saldo)})
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totalDebit)}
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totalKredit)}
          </td>
        </tr>
      </tfoot>
    </table>
  );
}

async function AlumniSection({ idKelas }: { idKelas: number | null }) {
  const rows = await getAlumniReport(idKelas);
  return (
    <table className="w-full border-collapse text-xs">
      <thead>
        <tr className="bg-slate-100">
          <th className="border border-slate-300 px-2 py-1.5 text-center">No</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">NIS</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">Nama Santri</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">Kelas Terakhir</th>
          <th className="border border-slate-300 px-2 py-1.5 text-center">Status</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">Wali / No HP</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Sisa Tabungan</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Sisa Tunggakan</th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={8} className="border border-slate-300 px-3 py-4 text-center text-slate-500">
              Tidak ada data alumni / santri pindah.
            </td>
          </tr>
        ) : (
          rows.map((r, i) => (
            <tr key={String(r.idSiswa)}>
              <td className="border border-slate-300 px-2 py-1.5 text-center">{i + 1}</td>
              <td className="border border-slate-300 px-2 py-1.5">{String(r.nisSiswa ?? "-")}</td>
              <td className="border border-slate-300 px-2 py-1.5">{String(r.nmSiswa ?? "-")}</td>
              <td className="border border-slate-300 px-2 py-1.5">{String(r.nmKelas ?? "-")}</td>
              <td className="border border-slate-300 px-2 py-1.5 text-center">
                {String(r.statusSiswa ?? "-")}
              </td>
              <td className="border border-slate-300 px-2 py-1.5">
                {String(r.nmOrtu ?? "-")} ({String(r.noHpOrtu ?? "-")})
              </td>
              <td className="border border-slate-300 px-2 py-1.5 text-right">
                {formatRupiah(Number(r.saldo ?? 0))}
              </td>
              <td className="border border-slate-300 px-2 py-1.5 text-right font-semibold">
                {formatRupiah(Number(r.totalTunggakan ?? 0))}
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}

async function PerKelasSection({
  idTahun,
  idKelas,
}: {
  idTahun: number | null;
  idKelas: number | null;
}) {
  const data = await getPembayaranPerKelas(idTahun, idKelas);
  return (
    <table className="w-full border-collapse text-xs">
      <thead>
        <tr className="bg-slate-100">
          <th className="border border-slate-300 px-2 py-1.5 text-center">No</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">Kelas</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Bulanan Masuk</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Bebas Masuk</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Total Tagihan</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Sisa</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Capaian</th>
        </tr>
      </thead>
      <tbody>
        {data.rows.map((r, i) => (
          <tr key={r.idKelas}>
            <td className="border border-slate-300 px-2 py-1.5 text-center">{i + 1}</td>
            <td className="border border-slate-300 px-2 py-1.5">{r.nmKelas}</td>
            <td className="border border-slate-300 px-2 py-1.5 text-right">
              {formatRupiah(r.masukBulanan)}
            </td>
            <td className="border border-slate-300 px-2 py-1.5 text-right">
              {formatRupiah(r.masukBebas)}
            </td>
            <td className="border border-slate-300 px-2 py-1.5 text-right">
              {formatRupiah(r.totalTagihan)}
            </td>
            <td className="border border-slate-300 px-2 py-1.5 text-right">
              {formatRupiah(r.sisa)}
            </td>
            <td className="border border-slate-300 px-2 py-1.5 text-right">{r.persen}%</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="bg-slate-50 font-bold">
          <td colSpan={4} className="border border-slate-300 px-2 py-1.5">
            TOTAL KESELURUHAN (MASUK: {formatRupiah(data.totalMasuk)})
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totalTagihan)}
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totalSisa)}
          </td>
          <td className="border border-slate-300 px-2 py-1.5" />
        </tr>
      </tfoot>
    </table>
  );
}

async function PerBulanSection({
  idTahun,
  idKelas,
  ketFilter,
}: {
  idTahun: number | null;
  idKelas: number | null;
  ketFilter: string | null;
}) {
  const data = await getPembayaranPerBulan(idTahun, idKelas, ketFilter);
  return (
    <table className="w-full border-collapse text-xs">
      <thead>
        <tr className="bg-slate-100">
          <th className="border border-slate-300 px-2 py-1.5 text-center">No</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">Bulan</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Item Lunas / Total</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Nominal Tagihan</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Nominal Lunas</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Sisa</th>
        </tr>
      </thead>
      <tbody>
        {data.rows.map((r, i) => (
          <tr key={r.idBulan}>
            <td className="border border-slate-300 px-2 py-1.5 text-center">{i + 1}</td>
            <td className="border border-slate-300 px-2 py-1.5">{r.nmBulan}</td>
            <td className="border border-slate-300 px-2 py-1.5 text-right">
              {r.itemLunas} / {r.totalTagihanItem}
            </td>
            <td className="border border-slate-300 px-2 py-1.5 text-right">
              {formatRupiah(r.nominalTagihan)}
            </td>
            <td className="border border-slate-300 px-2 py-1.5 text-right">
              {formatRupiah(r.nominalLunas)}
            </td>
            <td className="border border-slate-300 px-2 py-1.5 text-right">
              {formatRupiah(r.sisaTagihan)}
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="bg-slate-50 font-bold">
          <td colSpan={3} className="border border-slate-300 px-2 py-1.5">
            TOTAL
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totalTagihan)}
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totalLunas)}
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totalSisa)}
          </td>
        </tr>
      </tfoot>
    </table>
  );
}

async function TagihanSantriSection({
  idTahun,
  idKelas,
  triwulan,
}: {
  idTahun: number | null;
  idKelas: number | null;
  triwulan: number | null;
}) {
  const data = await getTagihanSantriReport(idTahun, idKelas, triwulan);
  return (
    <table className="w-full border-collapse text-xs">
      <thead>
        <tr className="bg-slate-100">
          <th className="border border-slate-300 px-2 py-1.5 text-center">No</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">NIS</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">Nama Santri</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">Kelas</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Bulanan</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Bebas</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Total Tagihan</th>
        </tr>
      </thead>
      <tbody>
        {data.rows.map((r, i) => (
          <tr key={r.idSiswa}>
            <td className="border border-slate-300 px-2 py-1.5 text-center">{i + 1}</td>
            <td className="border border-slate-300 px-2 py-1.5">{r.nisSiswa}</td>
            <td className="border border-slate-300 px-2 py-1.5">{r.nmSiswa}</td>
            <td className="border border-slate-300 px-2 py-1.5">{r.nmKelas}</td>
            <td className="border border-slate-300 px-2 py-1.5 text-right">
              {formatRupiah(r.tunggakanBulanan)}
            </td>
            <td className="border border-slate-300 px-2 py-1.5 text-right">
              {formatRupiah(r.tunggakanBebas)}
            </td>
            <td className="border border-slate-300 px-2 py-1.5 text-right font-semibold">
              {formatRupiah(r.totalTunggakan)}
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="bg-slate-50 font-bold">
          <td colSpan={4} className="border border-slate-300 px-2 py-1.5">
            TOTAL TUNGGAKAN ({data.rows.length} santri)
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totalBulanan)}
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totalBebas)}
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totalSemua)}
          </td>
        </tr>
      </tfoot>
    </table>
  );
}

async function HistoriPembayaranSection({
  tgl1,
  tgl2,
  idKelas,
}: {
  tgl1: string;
  tgl2: string;
  idKelas: number | null;
}) {
  const data = await getHistoriPembayaranReport(tgl1, tgl2, idKelas);
  return (
    <table className="w-full border-collapse text-xs">
      <thead>
        <tr className="bg-slate-100">
          <th className="border border-slate-300 px-2 py-1.5 text-center">No</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">Tanggal</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">Santri</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">Kelas</th>
          <th className="border border-slate-300 px-2 py-1.5 text-left">Pembayaran</th>
          <th className="border border-slate-300 px-2 py-1.5 text-center">Cara</th>
          <th className="border border-slate-300 px-2 py-1.5 text-right">Nominal</th>
        </tr>
      </thead>
      <tbody>
        {data.rows.map((r, i) => (
          <tr key={r.idTx}>
            <td className="border border-slate-300 px-2 py-1.5 text-center">{i + 1}</td>
            <td className="border border-slate-300 px-2 py-1.5">{r.tanggal}</td>
            <td className="border border-slate-300 px-2 py-1.5">
              {r.nisSiswa} - {r.nmSiswa}
            </td>
            <td className="border border-slate-300 px-2 py-1.5">{r.nmKelas}</td>
            <td className="border border-slate-300 px-2 py-1.5">
              {r.nmJenisBayar} ({r.detail})
            </td>
            <td className="border border-slate-300 px-2 py-1.5 text-center">{r.caraBayar}</td>
            <td className="border border-slate-300 px-2 py-1.5 text-right">
              {formatRupiah(r.nominal)}
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="bg-slate-50 font-bold">
          <td colSpan={6} className="border border-slate-300 px-2 py-1.5">
            TOTAL (Tunai: {formatRupiah(data.totalTunai)} | Transfer: {formatRupiah(data.totalTransfer)})
          </td>
          <td className="border border-slate-300 px-2 py-1.5 text-right">
            {formatRupiah(data.totalNominal)}
          </td>
        </tr>
      </tfoot>
    </table>
  );
}

export default function CetakLaporanPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Menyiapkan dokumen cetak...</div>}>
      <CetakContent searchParams={searchParams} />
    </Suspense>
  );
}
