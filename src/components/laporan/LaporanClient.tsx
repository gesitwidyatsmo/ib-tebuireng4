"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, FileSpreadsheet, Filter, Printer, RefreshCw } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import type { ReportKind } from "@/lib/laporan-queries";
import type { UserRole } from "@/lib/roles";

interface TahunOption {
  idTahunAjaran: number;
  nmTahunAjaran: string;
  aktif: string | null;
}

interface KelasOption {
  idKelas: number;
  nmKelas: string;
}

interface TabDef {
  id: ReportKind;
  label: string;
  roles: UserRole[];
  hasPeriod: boolean;
  hasTahun: boolean;
  hasKelas: boolean;
  hasTriwulan?: boolean;
  hasKet?: boolean;
}

const REPORT_TABS: TabDef[] = [
  { id: "kondisi_keuangan", label: "Kondisi Keuangan", roles: ["admin"], hasPeriod: false, hasTahun: false, hasKelas: false },
  { id: "rekap_harian", label: "Rekap Penerimaan", roles: ["admin", "pembayaran"], hasPeriod: true, hasTahun: false, hasKelas: false },
  { id: "histori_pembayaran", label: "Histori Pembayaran", roles: ["admin", "pembayaran"], hasPeriod: true, hasTahun: false, hasKelas: true },
  { id: "per_kelas", label: "Pemb. Per Kelas", roles: ["admin", "pembayaran"], hasPeriod: false, hasTahun: true, hasKelas: true },
  { id: "per_bulan", label: "Pemb. Per Bulan", roles: ["admin", "pembayaran"], hasPeriod: false, hasTahun: true, hasKelas: true, hasKet: true },
  { id: "tagihan_santri", label: "Tagihan / Triwulan", roles: ["admin", "pembayaran"], hasPeriod: false, hasTahun: true, hasKelas: true, hasTriwulan: true },
  { id: "pembagian_spp", label: "Pembagian SPP", roles: ["admin"], hasPeriod: true, hasTahun: true, hasKelas: false },
  { id: "per_pos", label: "Rekap per Pos Bayar", roles: ["admin"], hasPeriod: false, hasTahun: true, hasKelas: false },
  { id: "jurnal_umum", label: "Jurnal Umum", roles: ["admin"], hasPeriod: true, hasTahun: true, hasKelas: false },
  { id: "jurnal_kos", label: "Jurnal Kos Makan", roles: ["admin", "kosmakan"], hasPeriod: true, hasTahun: true, hasKelas: false },
  { id: "jurnal_pmb", label: "Jurnal Lain-lain", roles: ["admin", "pembangunan"], hasPeriod: true, hasTahun: true, hasKelas: false },
  { id: "tabungan", label: "Rekap Tabungan", roles: ["admin", "tabungan"], hasPeriod: true, hasTahun: false, hasKelas: false },
  { id: "alumni", label: "Alumni & Tagihan", roles: ["admin"], hasPeriod: false, hasTahun: false, hasKelas: true },
];

function getDefaultDates() {
  const today = new Date().toISOString().slice(0, 10);
  const first = `${today.slice(0, 8)}01`;
  return { first, today };
}

function getDefaultTab(role: UserRole): ReportKind {
  if (role === "pembayaran") return "rekap_harian";
  if (role === "pembangunan") return "jurnal_pmb";
  if (role === "kosmakan") return "jurnal_kos";
  if (role === "tabungan") return "tabungan";
  return "kondisi_keuangan";
}

export function LaporanClient({ role }: { role: UserRole }) {
  const allowedTabs = useMemo(
    () => REPORT_TABS.filter((t) => t.roles.includes(role)),
    [role]
  );

  const { first, today } = useMemo(() => getDefaultDates(), []);
  const [activeTab, setActiveTab] = useState<ReportKind>(() => getDefaultTab(role));
  const [tgl1, setTgl1] = useState(first);
  const [tgl2, setTgl2] = useState(today);
  const [tahun, setTahun] = useState("all");
  const [kelas, setKelas] = useState("all");
  const [triwulan, setTriwulan] = useState("all");
  const [ketFilter, setKetFilter] = useState("");

  const [tahunList, setTahunList] = useState<TahunOption[]>([]);
  const [kelasList, setKelasList] = useState<KelasOption[]>([]);
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currentTabDef = useMemo(
    () => allowedTabs.find((t) => t.id === activeTab) ?? allowedTabs[0],
    [allowedTabs, activeTab]
  );

  function buildQueryString(
    tab: ReportKind,
    pTgl1: string,
    pTgl2: string,
    pTahun: string,
    pKelas: string,
    pTriwulan = triwulan,
    pKet = ketFilter
  ) {
    const sp = new URLSearchParams({
      report: tab,
      tgl1: pTgl1,
      tgl2: pTgl2,
      tahun: pTahun,
      kelas: pKelas,
      triwulan: pTriwulan,
      ket: pKet,
    });
    return sp.toString();
  }

  async function loadReport(
    tab: ReportKind,
    pTgl1 = tgl1,
    pTgl2 = tgl2,
    pTahun = tahun,
    pKelas = kelas,
    pTriwulan = triwulan,
    pKet = ketFilter
  ) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/laporan?${buildQueryString(tab, pTgl1, pTgl2, pTahun, pKelas, pTriwulan, pKet)}`
      );
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.message ?? "Gagal memuat laporan.");
        setData(null);
      } else {
        setData(json.data ?? null);
      }
    } catch {
      setError("Koneksi gagal saat memuat laporan.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    const initialTab = getDefaultTab(role);
    const sp = new URLSearchParams({
      report: initialTab,
      tgl1: first,
      tgl2: today,
      tahun: "all",
      kelas: "all",
      triwulan: "all",
      ket: "",
    });
    Promise.all([
      fetch("/api/laporan?mode=options").then((r) => r.json()),
      fetch(`/api/laporan?${sp.toString()}`).then((r) => r.json()),
    ])
      .then(([optJson, repJson]) => {
        if (!active) return;
        if (optJson?.ok) {
          setTahunList(optJson.tahunList ?? []);
          setKelasList(optJson.kelasList ?? []);
        }
        if (repJson?.ok) {
          setData(repJson.data ?? null);
        } else {
          setError(repJson?.message ?? "Gagal memuat data awal laporan.");
        }
      })
      .catch(() => {
        if (active) setError("Gagal menghubungi server laporan.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [role, first, today]);

  function handleTabChange(nextTab: ReportKind) {
    setActiveTab(nextTab);
    void loadReport(nextTab, tgl1, tgl2, tahun, kelas);
  }

  const queryParams = buildQueryString(activeTab, tgl1, tgl2, tahun, kelas, triwulan, ketFilter);
  const cetakHref = `/laporan/cetak?${queryParams}`;
  const exportHref = `/api/laporan/export?${queryParams}`;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Laporan Keuangan & Ekspor</h1>
          <p className="text-sm text-slate-500">
            Rekapitulasi keuangan terintegrasi dengan tampilan cetak A4 & unduh Excel (.xlsx).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={cetakHref}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            <Printer className="h-4 w-4 text-emerald-700" />
            Cetak Laporan
          </Link>
          <a
            href={exportHref}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel (.xlsx)
          </a>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
        {allowedTabs.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-emerald-700 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      {(currentTabDef?.hasPeriod ||
        currentTabDef?.hasTahun ||
        currentTabDef?.hasKelas ||
        currentTabDef?.hasTriwulan ||
        currentTabDef?.hasKet) && (
        <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          {currentTabDef.hasPeriod && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Dari Tanggal</label>
                <input
                  type="date"
                  value={tgl1}
                  onChange={(e) => setTgl1(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm text-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Sampai Tanggal</label>
                <input
                  type="date"
                  value={tgl2}
                  onChange={(e) => setTgl2(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm text-slate-800"
                />
              </div>
            </>
          )}
          {currentTabDef.hasTahun && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Tahun Ajaran</label>
              <select
                value={tahun}
                onChange={(e) => setTahun(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800"
              >
                <option value="all">Semua Tahun Ajaran</option>
                {tahunList.map((t) => (
                  <option key={t.idTahunAjaran} value={String(t.idTahunAjaran)}>
                    {t.nmTahunAjaran} {t.aktif === "Y" ? "(Aktif)" : ""}
                  </option>
                ))}
              </select>
            </div>
          )}
          {currentTabDef.hasKelas && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Kelas</label>
              <select
                value={kelas}
                onChange={(e) => setKelas(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800"
              >
                <option value="all">Semua Kelas</option>
                {kelasList.map((k) => (
                  <option key={k.idKelas} value={String(k.idKelas)}>
                    {k.nmKelas}
                  </option>
                ))}
              </select>
            </div>
          )}
          {currentTabDef.hasTriwulan && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Triwulan Bulanan</label>
              <select
                value={triwulan}
                onChange={(e) => setTriwulan(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800"
              >
                <option value="all">Semua Bulan</option>
                <option value="1">Triwulan 1 (Jul–Sep)</option>
                <option value="2">Triwulan 2 (Okt–Des)</option>
                <option value="3">Triwulan 3 (Jan–Mar)</option>
                <option value="4">Triwulan 4 (Apr–Jun)</option>
              </select>
            </div>
          )}
          {currentTabDef.hasKet && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Kategori Santri (KIP/dll)
              </label>
              <input
                type="text"
                value={ketFilter}
                onChange={(e) => setKetFilter(e.target.value)}
                placeholder="Semua (mis. KIP)"
                className="w-36 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800"
              />
            </div>
          )}
          <button
            type="button"
            onClick={() => void loadReport(activeTab, tgl1, tgl2, tahun, kelas)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <Filter className="h-3.5 w-3.5" />
            Terapkan Filter
          </button>
        </div>
      )}

      {/* Body */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
            <RefreshCw className="h-4 w-4 animate-spin" />
            Memuat data laporan...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        ) : !data ? (
          <div className="py-10 text-center text-sm text-slate-500">Data belum tersedia.</div>
        ) : (
          <ReportPreview tab={activeTab} data={data} />
        )}
      </div>

      <div className="flex items-center justify-end gap-2 text-xs text-slate-400">
        <Download className="h-3.5 w-3.5" />
        <span>Semua angka berasal langsung dari database operasional MySQL/MariaDB.</span>
      </div>
    </div>
  );
}

function ReportPreview({ tab, data }: { tab: ReportKind; data: Record<string, unknown> }) {
  if (tab === "kondisi_keuangan") {
    const items = (data.items as Array<{ uraian: string; masuk: number; keluar: number }>) ?? [];
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-medium text-emerald-700">Total Pemasukan Kas</p>
            <p className="mt-1 text-lg font-bold text-emerald-900">
              {formatRupiah(Number(data.totalPemasukan ?? 0))}
            </p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
            <p className="text-xs font-medium text-rose-700">Total Pengeluaran Kas</p>
            <p className="mt-1 text-lg font-bold text-rose-900">
              {formatRupiah(Number(data.totalPengeluaran ?? 0))}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-600">Saldo Bersih Operasional</p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {formatRupiah(Number(data.saldoBersih ?? 0))}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2.5 pr-4">Uraian Kas / Sumber</th>
                <th className="py-2.5 px-4 text-right">Pemasukan</th>
                <th className="py-2.5 px-4 text-right">Pengeluaran</th>
                <th className="py-2.5 pl-4 text-right">Selisih</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item.uraian}>
                  <td className="py-2.5 pr-4 font-medium text-slate-800">{item.uraian}</td>
                  <td className="py-2.5 px-4 text-right text-emerald-700">
                    {formatRupiah(item.masuk)}
                  </td>
                  <td className="py-2.5 px-4 text-right text-rose-600">
                    {formatRupiah(item.keluar)}
                  </td>
                  <td className="py-2.5 pl-4 text-right font-semibold text-slate-900">
                    {formatRupiah(item.masuk - item.keluar)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 px-4 py-3 text-sm">
            <span className="text-slate-500">Saldo Titipan Tabungan Santri: </span>
            <strong className="text-slate-900">
              {formatRupiah(Number(data.saldoTabungan ?? 0))}
            </strong>
          </div>
          <div className="rounded-xl border border-slate-200 px-4 py-3 text-sm">
            <span className="text-slate-500">Sisa Piutang / Hutang Toko: </span>
            <strong className="text-slate-900">
              {formatRupiah(Number(data.sisaHutangToko ?? 0))}
            </strong>
          </div>
        </div>
      </div>
    );
  }

  if (tab === "rekap_harian") {
    const pemasukan =
      (data.pemasukan as Array<{ idJenisBayar: number; nama: string; tahunAjaran: string; jumlah: number }>) ??
      [];
    const pengeluaran =
      (data.pengeluaran as Array<{ id: number; tgl: string; ket: string; kategori: string; jumlah: number }>) ??
      [];
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm">
            <span className="text-emerald-700">Total Pemasukan</span>
            <p className="text-base font-bold text-emerald-900">
              {formatRupiah(Number(data.totalPemasukan ?? 0))}
            </p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm">
            <span className="text-rose-700">Total Pengeluaran</span>
            <p className="text-base font-bold text-rose-900">
              {formatRupiah(Number(data.totalPengeluaran ?? 0))}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
            <span className="text-slate-600">Saldo Periode</span>
            <p className="text-base font-bold text-slate-900">
              {formatRupiah(Number(data.saldo ?? 0))}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            Penerimaan Pembayaran
          </h3>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-3">Jenis Pembayaran</th>
                <th className="py-2 px-3">Tahun Ajaran</th>
                <th className="py-2 pl-3 text-right">Jumlah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pemasukan.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-6 text-center text-slate-400">
                    Tidak ada penerimaan pada rentang tanggal ini.
                  </td>
                </tr>
              ) : (
                pemasukan.map((r) => (
                  <tr key={r.idJenisBayar}>
                    <td className="py-2 pr-3 font-medium text-slate-800">{r.nama}</td>
                    <td className="py-2 px-3 text-slate-600">{r.tahunAjaran}</td>
                    <td className="py-2 pl-3 text-right font-semibold text-emerald-700">
                      {formatRupiah(r.jumlah)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="overflow-x-auto">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            Pengeluaran Jurnal Umum
          </h3>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-3">Tanggal</th>
                <th className="py-2 px-3">Kategori</th>
                <th className="py-2 px-3">Keterangan</th>
                <th className="py-2 pl-3 text-right">Jumlah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pengeluaran.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-400">
                    Tidak ada pengeluaran pada rentang tanggal ini.
                  </td>
                </tr>
              ) : (
                pengeluaran.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-3 text-slate-600">{r.tgl}</td>
                    <td className="py-2 px-3 text-slate-700">{r.kategori}</td>
                    <td className="py-2 px-3 text-slate-700">{r.ket}</td>
                    <td className="py-2 pl-3 text-right font-semibold text-rose-600">
                      {formatRupiah(r.jumlah)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === "pembagian_spp") {
    const rows =
      (data.rows as Array<{
        idKelas: number;
        nmKelas: string;
        jumlah: number;
        makan: number;
        administrasi: number;
        pembangunan: number;
        pengajian: number;
      }>) ?? [];
    const totals = (data.totals as Record<string, number>) ?? {};
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="py-2.5 pr-3">Kelas</th>
              <th className="py-2.5 px-3 text-right">Total Masuk</th>
              <th className="py-2.5 px-3 text-right">Makan (56.25%)</th>
              <th className="py-2.5 px-3 text-right">Adm (28.75%)</th>
              <th className="py-2.5 px-3 text-right">PMB (12.50%)</th>
              <th className="py-2.5 pl-3 text-right">Pengajian (2.50%)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-6 text-center text-slate-400">
                  Belum ada data penerimaan SPP pada periode ini.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.idKelas}>
                  <td className="py-2 pr-3 font-medium text-slate-800">{r.nmKelas}</td>
                  <td className="py-2 px-3 text-right font-semibold">{formatRupiah(r.jumlah)}</td>
                  <td className="py-2 px-3 text-right">{formatRupiah(r.makan)}</td>
                  <td className="py-2 px-3 text-right">{formatRupiah(r.administrasi)}</td>
                  <td className="py-2 px-3 text-right">{formatRupiah(r.pembangunan)}</td>
                  <td className="py-2 pl-3 text-right">{formatRupiah(r.pengajian)}</td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot className="border-t-2 border-slate-200 font-bold text-slate-900">
            <tr>
              <td className="py-2.5 pr-3">TOTAL</td>
              <td className="py-2.5 px-3 text-right">{formatRupiah(totals.jumlah ?? 0)}</td>
              <td className="py-2.5 px-3 text-right">{formatRupiah(totals.makan ?? 0)}</td>
              <td className="py-2.5 px-3 text-right">{formatRupiah(totals.administrasi ?? 0)}</td>
              <td className="py-2.5 px-3 text-right">{formatRupiah(totals.pembangunan ?? 0)}</td>
              <td className="py-2.5 pl-3 text-right">{formatRupiah(totals.pengajian ?? 0)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    );
  }

  if (tab === "per_pos") {
    const rows =
      (data.rows as Array<{
        idJenisBayar: number;
        nmPosBayar: string;
        nmJenisBayar: string;
        tipeBayar: string;
        nmTahunAjaran: string;
        totalTagihan: number;
        totalMasuk: number;
        sisaTunggakan: number;
      }>) ?? [];
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="py-2.5 pr-3">Pos Bayar</th>
              <th className="py-2.5 px-3">Jenis Pembayaran</th>
              <th className="py-2.5 px-3">Tipe</th>
              <th className="py-2.5 px-3 text-right">Total Tagihan</th>
              <th className="py-2.5 px-3 text-right">Sudah Masuk</th>
              <th className="py-2.5 pl-3 text-right">Sisa Tunggakan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.idJenisBayar}>
                <td className="py-2 pr-3 font-medium text-slate-800">{r.nmPosBayar}</td>
                <td className="py-2 px-3">
                  {r.nmJenisBayar}{" "}
                  <span className="text-xs text-slate-400">({r.nmTahunAjaran})</span>
                </td>
                <td className="py-2 px-3 text-xs uppercase text-slate-500">{r.tipeBayar}</td>
                <td className="py-2 px-3 text-right">{formatRupiah(r.totalTagihan)}</td>
                <td className="py-2 px-3 text-right text-emerald-700">{formatRupiah(r.totalMasuk)}</td>
                <td className="py-2 pl-3 text-right font-semibold text-amber-700">
                  {formatRupiah(r.sisaTunggakan)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-slate-200 font-bold text-slate-900">
            <tr>
              <td colSpan={3} className="py-2.5 pr-3">
                TOTAL
              </td>
              <td className="py-2.5 px-3 text-right">
                {formatRupiah(Number(data.totalTagihan ?? 0))}
              </td>
              <td className="py-2.5 px-3 text-right text-emerald-700">
                {formatRupiah(Number(data.totalMasuk ?? 0))}
              </td>
              <td className="py-2.5 pl-3 text-right text-amber-700">
                {formatRupiah(Number(data.totalSisa ?? 0))}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    );
  }

  if (tab === "jurnal_umum" || tab === "jurnal_pmb" || tab === "jurnal_kos") {
    const rows =
      (data.rows as Array<{
        id: number;
        tgl: string;
        nmPosBayar: string;
        kategori: string;
        ket: string;
        penerimaan: number;
        pengeluaran: number;
      }>) ?? [];
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm">
            <span className="text-emerald-700">Penerimaan</span>
            <p className="font-bold text-emerald-900">{formatRupiah(Number(data.totalMasuk ?? 0))}</p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm">
            <span className="text-rose-700">Pengeluaran</span>
            <p className="font-bold text-rose-900">{formatRupiah(Number(data.totalKeluar ?? 0))}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
            <span className="text-slate-600">Saldo</span>
            <p className="font-bold text-slate-900">{formatRupiah(Number(data.saldo ?? 0))}</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-3">Tanggal</th>
                <th className="py-2 px-3">Pos / Kategori</th>
                <th className="py-2 px-3">Keterangan</th>
                <th className="py-2 px-3 text-right">Masuk</th>
                <th className="py-2 pl-3 text-right">Keluar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-400">
                    Tidak ada transaksi jurnal pada periode ini.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-3 text-slate-600">{r.tgl}</td>
                    <td className="py-2 px-3 text-slate-700">
                      {r.nmPosBayar} / {r.kategori}
                    </td>
                    <td className="py-2 px-3 text-slate-700">{r.ket}</td>
                    <td className="py-2 px-3 text-right text-emerald-700">
                      {formatRupiah(r.penerimaan)}
                    </td>
                    <td className="py-2 pl-3 text-right text-rose-600">
                      {formatRupiah(r.pengeluaran)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === "tabungan") {
    const rows =
      (data.rows as Array<{
        idTransaksi: string;
        tanggal: string;
        nisSiswa: string;
        nmSiswa: string;
        nmKelas: string;
        debit: number;
        kredit: number;
        keterangan: string;
      }>) ?? [];
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm">
            <span className="text-emerald-700">Total Setoran (Debit)</span>
            <p className="font-bold text-emerald-900">{formatRupiah(Number(data.totalDebit ?? 0))}</p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm">
            <span className="text-rose-700">Total Penarikan (Kredit)</span>
            <p className="font-bold text-rose-900">{formatRupiah(Number(data.totalKredit ?? 0))}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
            <span className="text-slate-600">Selisih Mutasi</span>
            <p className="font-bold text-slate-900">{formatRupiah(Number(data.saldo ?? 0))}</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-3">Tanggal</th>
                <th className="py-2 px-3">Santri</th>
                <th className="py-2 px-3">Kelas</th>
                <th className="py-2 px-3">Keterangan</th>
                <th className="py-2 px-3 text-right">Setor</th>
                <th className="py-2 pl-3 text-right">Tarik</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    Tidak ada transaksi tabungan pada periode ini.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.idTransaksi}>
                    <td className="py-2 pr-3 text-slate-600">{r.tanggal}</td>
                    <td className="py-2 px-3 font-medium text-slate-800">
                      {r.nisSiswa} - {r.nmSiswa}
                    </td>
                    <td className="py-2 px-3 text-slate-600">{r.nmKelas}</td>
                    <td className="py-2 px-3 text-slate-600">{r.keterangan}</td>
                    <td className="py-2 px-3 text-right text-emerald-700">
                      {formatRupiah(r.debit)}
                    </td>
                    <td className="py-2 pl-3 text-right text-rose-600">{formatRupiah(r.kredit)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === "per_kelas") {
    const rows =
      (data.rows as Array<{
        idKelas: number;
        nmKelas: string;
        tagihanBulanan: number;
        masukBulanan: number;
        tagihanBebas: number;
        masukBebas: number;
        totalTagihan: number;
        totalMasuk: number;
        sisa: number;
        persen: number;
      }>) ?? [];
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
            <span className="text-slate-600">Total Tagihan</span>
            <p className="font-bold text-slate-900">{formatRupiah(Number(data.totalTagihan ?? 0))}</p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm">
            <span className="text-emerald-700">Total Masuk</span>
            <p className="font-bold text-emerald-900">{formatRupiah(Number(data.totalMasuk ?? 0))}</p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm">
            <span className="text-rose-700">Sisa Tunggakan</span>
            <p className="font-bold text-rose-900">{formatRupiah(Number(data.totalSisa ?? 0))}</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-3">Kelas</th>
                <th className="py-2 px-3 text-right">Bulanan Masuk</th>
                <th className="py-2 px-3 text-right">Bebas Masuk</th>
                <th className="py-2 px-3 text-right">Total Tagihan</th>
                <th className="py-2 px-3 text-right">Sisa</th>
                <th className="py-2 pl-3 text-right">Capaian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.idKelas}>
                  <td className="py-2 pr-3 font-medium text-slate-800">{r.nmKelas}</td>
                  <td className="py-2 px-3 text-right text-slate-700">{formatRupiah(r.masukBulanan)}</td>
                  <td className="py-2 px-3 text-right text-slate-700">{formatRupiah(r.masukBebas)}</td>
                  <td className="py-2 px-3 text-right text-slate-700">{formatRupiah(r.totalTagihan)}</td>
                  <td className="py-2 px-3 text-right font-semibold text-rose-600">{formatRupiah(r.sisa)}</td>
                  <td className="py-2 pl-3 text-right font-semibold text-emerald-700">{r.persen}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === "per_bulan") {
    const rows =
      (data.rows as Array<{
        idBulan: string;
        nmBulan: string;
        totalTagihanItem: number;
        itemLunas: number;
        nominalTagihan: number;
        nominalLunas: number;
        sisaTagihan: number;
      }>) ?? [];
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
            <span className="text-slate-600">Total Tagihan Bulanan</span>
            <p className="font-bold text-slate-900">{formatRupiah(Number(data.totalTagihan ?? 0))}</p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm">
            <span className="text-emerald-700">Total Lunas</span>
            <p className="font-bold text-emerald-900">{formatRupiah(Number(data.totalLunas ?? 0))}</p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm">
            <span className="text-rose-700">Sisa Belum Bayar</span>
            <p className="font-bold text-rose-900">{formatRupiah(Number(data.totalSisa ?? 0))}</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-3">Bulan</th>
                <th className="py-2 px-3 text-right">Item Lunas / Total</th>
                <th className="py-2 px-3 text-right">Nominal Tagihan</th>
                <th className="py-2 px-3 text-right">Nominal Lunas</th>
                <th className="py-2 pl-3 text-right">Sisa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.idBulan}>
                  <td className="py-2 pr-3 font-medium text-slate-800">{r.nmBulan}</td>
                  <td className="py-2 px-3 text-right text-slate-600">
                    {r.itemLunas} / {r.totalTagihanItem}
                  </td>
                  <td className="py-2 px-3 text-right text-slate-700">{formatRupiah(r.nominalTagihan)}</td>
                  <td className="py-2 px-3 text-right font-semibold text-emerald-700">
                    {formatRupiah(r.nominalLunas)}
                  </td>
                  <td className="py-2 pl-3 text-right font-semibold text-rose-600">
                    {formatRupiah(r.sisaTagihan)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === "tagihan_santri") {
    const rows =
      (data.rows as Array<{
        idSiswa: number;
        nisSiswa: string;
        nmSiswa: string;
        nmKelas: string;
        nmOrtu: string;
        noHpOrtu: string;
        tunggakanBulanan: number;
        tunggakanBebas: number;
        totalTunggakan: number;
      }>) ?? [];
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
            <span className="text-slate-600">Tunggakan Bulanan</span>
            <p className="font-bold text-slate-900">{formatRupiah(Number(data.totalBulanan ?? 0))}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
            <span className="text-slate-600">Tunggakan Bebas</span>
            <p className="font-bold text-slate-900">{formatRupiah(Number(data.totalBebas ?? 0))}</p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm">
            <span className="text-rose-700">Total Tagihan Santri ({rows.length} santri)</span>
            <p className="font-bold text-rose-900">{formatRupiah(Number(data.totalSemua ?? 0))}</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-3">NIS</th>
                <th className="py-2 px-3">Santri</th>
                <th className="py-2 px-3">Kelas</th>
                <th className="py-2 px-3 text-right">Bulanan</th>
                <th className="py-2 px-3 text-right">Bebas</th>
                <th className="py-2 pl-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    Tidak ada tunggakan sesuai filter.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.idSiswa}>
                    <td className="py-2 pr-3 font-mono text-xs text-slate-600">{r.nisSiswa}</td>
                    <td className="py-2 px-3 font-medium text-slate-800">{r.nmSiswa}</td>
                    <td className="py-2 px-3 text-slate-600">{r.nmKelas}</td>
                    <td className="py-2 px-3 text-right text-slate-700">
                      {formatRupiah(r.tunggakanBulanan)}
                    </td>
                    <td className="py-2 px-3 text-right text-slate-700">
                      {formatRupiah(r.tunggakanBebas)}
                    </td>
                    <td className="py-2 pl-3 text-right font-bold text-rose-700">
                      {formatRupiah(r.totalTunggakan)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === "histori_pembayaran") {
    const rows =
      (data.rows as Array<{
        idTx: string;
        tipe: string;
        tanggal: string;
        nisSiswa: string;
        nmSiswa: string;
        nmKelas: string;
        nmJenisBayar: string;
        detail: string;
        caraBayar: string;
        nominal: number;
      }>) ?? [];
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm">
            <span className="text-emerald-700">Tunai</span>
            <p className="font-bold text-emerald-900">{formatRupiah(Number(data.totalTunai ?? 0))}</p>
          </div>
          <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm">
            <span className="text-sky-700">Transfer</span>
            <p className="font-bold text-sky-900">{formatRupiah(Number(data.totalTransfer ?? 0))}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
            <span className="text-slate-600">Total ({rows.length} transaksi)</span>
            <p className="font-bold text-slate-900">{formatRupiah(Number(data.totalNominal ?? 0))}</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-3">Tanggal</th>
                <th className="py-2 px-3">Santri</th>
                <th className="py-2 px-3">Pembayaran</th>
                <th className="py-2 px-3">Cara</th>
                <th className="py-2 pl-3 text-right">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-400">
                    Tidak ada histori pembayaran pada periode ini.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.idTx}>
                    <td className="py-2 pr-3 text-slate-600">{r.tanggal}</td>
                    <td className="py-2 px-3">
                      <p className="font-medium text-slate-800">{r.nmSiswa}</p>
                      <p className="text-xs text-slate-500">
                        {r.nisSiswa} · {r.nmKelas}
                      </p>
                    </td>
                    <td className="py-2 px-3 text-slate-700">
                      {r.nmJenisBayar} ({r.detail})
                    </td>
                    <td className="py-2 px-3 text-slate-600">{r.caraBayar}</td>
                    <td className="py-2 pl-3 text-right font-semibold text-emerald-700">
                      {formatRupiah(r.nominal)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // alumni (data is array in /api/laporan response!)
  const alumniRows = Array.isArray(data) ? (data as Array<Record<string, unknown>>) : [];
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr>
            <th className="py-2 pr-3">NIS</th>
            <th className="py-2 px-3">Nama Santri</th>
            <th className="py-2 px-3">Kelas</th>
            <th className="py-2 px-3">Status</th>
            <th className="py-2 px-3">Wali</th>
            <th className="py-2 px-3 text-right">Saldo Tabungan</th>
            <th className="py-2 pl-3 text-right">Sisa Tunggakan</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {alumniRows.length === 0 ? (
            <tr>
              <td colSpan={7} className="py-6 text-center text-slate-400">
                Tidak ada data alumni / mutasi keluar.
              </td>
            </tr>
          ) : (
            alumniRows.map((r) => (
              <tr key={String(r.idSiswa)}>
                <td className="py-2 pr-3 text-slate-600">{String(r.nisSiswa ?? "-")}</td>
                <td className="py-2 px-3 font-medium text-slate-800">{String(r.nmSiswa ?? "-")}</td>
                <td className="py-2 px-3 text-slate-600">{String(r.nmKelas ?? "-")}</td>
                <td className="py-2 px-3">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {String(r.statusSiswa ?? "-")}
                  </span>
                </td>
                <td className="py-2 px-3 text-slate-600">
                  {String(r.nmOrtu ?? "-")} ({String(r.noHpOrtu ?? "-")})
                </td>
                <td className="py-2 px-3 text-right font-semibold text-slate-800">
                  {formatRupiah(Number(r.saldo ?? 0))}
                </td>
                <td className="py-2 pl-3 text-right font-semibold text-rose-700">
                  {formatRupiah(Number(r.totalTunggakan ?? 0))}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
