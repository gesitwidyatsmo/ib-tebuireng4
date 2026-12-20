"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Coins, Download, Plus, Printer, Search, Trash2, Users } from "lucide-react";
import { formatRupiah } from "@/lib/format";

interface NasabahRow {
  idSiswa: number;
  nisSiswa: string | null;
  nmSiswa: string | null;
  nmKelas: string | null;
  saldo: number;
  statusSiswa: string | null;
}

interface TransaksiRow {
  idTransaksi: string;
  idSiswa: string;
  tanggal: string;
  debit: number;
  kredit: number;
  keterangan: string;
  nisSiswa: string | null;
  nmSiswa: string | null;
  nmKelas: string | null;
}

export function TabunganClient() {
  const [tab, setTab] = useState<"transaksi" | "nasabah">("transaksi");
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [summary, setSummary] = useState({ totalDebit: 0, totalKredit: 0, totalSaldo: 0 });
  const [txRows, setTxRows] = useState<TransaksiRow[]>([]);
  const [nasabahRows, setNasabahRows] = useState<NasabahRow[]>([]);
  const [nasabahQuery, setNasabahQuery] = useState("");
  const [filterTgl1, setFilterTgl1] = useState("");
  const [filterTgl2, setFilterTgl2] = useState("");

  // New transaction form
  const [searchSantri, setSearchSantri] = useState("");
  const [santriOptions, setSantriOptions] = useState<NasabahRow[]>([]);
  const [selectedSantri, setSelectedSantri] = useState<NasabahRow | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [txForm, setTxForm] = useState({
    jenis: "debit" as "debit" | "kredit",
    nominal: "",
    tanggal: new Date().toISOString().slice(0, 10),
    keterangan: "",
  });

  const reloadTx = useCallback(async () => {
    const sp = new URLSearchParams();
    if (filterTgl1) sp.set("tgl1", filterTgl1);
    if (filterTgl2) sp.set("tgl2", filterTgl2);
    const res = await fetch(`/api/tabungan?${sp.toString()}`);
    const json = (await res.json()) as {
      ok: boolean;
      data?: TransaksiRow[];
      summary?: { totalDebit: number; totalKredit: number; totalSaldo: number };
    };
    if (json.ok) {
      setTxRows(json.data ?? []);
      if (json.summary) setSummary(json.summary);
    }
  }, [filterTgl1, filterTgl2]);

  const reloadNasabah = useCallback(async (q: string) => {
    const res = await fetch(`/api/tabungan?mode=nasabah&q=${encodeURIComponent(q)}`);
    const json = (await res.json()) as { ok: boolean; data?: NasabahRow[] };
    if (json.ok) setNasabahRows(json.data ?? []);
  }, []);

  useEffect(() => {
    let active = true;
    const sp = new URLSearchParams();
    if (filterTgl1) sp.set("tgl1", filterTgl1);
    if (filterTgl2) sp.set("tgl2", filterTgl2);
    fetch(`/api/tabungan?${sp.toString()}`)
      .then((r) => r.json())
      .then(
        (json: {
          ok: boolean;
          data?: TransaksiRow[];
          summary?: { totalDebit: number; totalKredit: number; totalSaldo: number };
        }) => {
          if (!active || !json.ok) return;
          setTxRows(json.data ?? []);
          if (json.summary) setSummary(json.summary);
        }
      );
    return () => {
      active = false;
    };
  }, [filterTgl1, filterTgl2]);

  useEffect(() => {
    if (tab !== "nasabah") return;
    let active = true;
    fetch(`/api/tabungan?mode=nasabah&q=${encodeURIComponent(nasabahQuery)}`)
      .then((r) => r.json())
      .then((json: { ok: boolean; data?: NasabahRow[] }) => {
        if (active && json.ok) setNasabahRows(json.data ?? []);
      });
    return () => {
      active = false;
    };
  }, [tab, nasabahQuery]);

  async function findSantri(e: FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/tabungan?mode=nasabah&q=${encodeURIComponent(searchSantri)}`);
    const json = (await res.json()) as { ok: boolean; data?: NasabahRow[] };
    if (json.ok) setSantriOptions(json.data ?? []);
  }

  async function submitTx(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    if (!selectedSantri) {
      setBanner({ type: "err", text: "Pilih nasabah / santri terlebih dahulu." });
      return;
    }
    setSubmitting(true);
    setBanner(null);
    try {
      const res = await fetch("/api/tabungan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idSiswa: selectedSantri.idSiswa,
          jenis: txForm.jenis,
          nominal: Number(txForm.nominal || 0),
          tanggal: txForm.tanggal,
          keterangan: txForm.keterangan,
        }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string; saldoBaru?: number };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        setSelectedSantri((prev) =>
          prev ? { ...prev, saldo: json.saldoBaru ?? prev.saldo } : prev
        );
        setTxForm({
          jenis: txForm.jenis,
          nominal: "",
          tanggal: new Date().toISOString().slice(0, 10),
          keterangan: "",
        });
        await Promise.all([reloadTx(), reloadNasabah(nasabahQuery)]);
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteTx(id: string) {
    if (deletingId) return;
    if (!confirm(`Hapus transaksi ${id}? Saldo santri akan otomatis dihitung ulang.`)) return;
    setDeletingId(id);
    setBanner(null);
    try {
      const res = await fetch(`/api/tabungan?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      const json = (await res.json()) as {
        ok: boolean;
        message?: string;
        idSiswa?: number;
        saldoBaru?: number | null;
      };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        if (typeof json.idSiswa === "number" && typeof json.saldoBaru === "number") {
          const { idSiswa: updatedId, saldoBaru } = json;
          setSelectedSantri((prev) =>
            prev && prev.idSiswa === updatedId ? { ...prev, saldo: saldoBaru } : prev
          );
          setSantriOptions((prev) =>
            prev.map((s) => (s.idSiswa === updatedId ? { ...s, saldo: saldoBaru } : s))
          );
        }
        await Promise.all([reloadTx(), reloadNasabah(nasabahQuery)]);
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Tabungan &amp; Nasabah Santri</h1>
        <p className="text-xs text-slate-500">
          Setoran, penarikan tabungan santri, dan sinkronisasi saldo otomatis.
        </p>
      </div>

      {banner && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            banner.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {banner.text}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div>
            <p className="text-xs text-slate-500">Total Setoran (Debit)</p>
            <p className="mt-1 text-lg font-bold text-emerald-700">
              {formatRupiah(summary.totalDebit)}
            </p>
          </div>
          <ArrowDownLeft className="h-6 w-6 text-emerald-600" />
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div>
            <p className="text-xs text-slate-500">Total Penarikan (Kredit)</p>
            <p className="mt-1 text-lg font-bold text-rose-700">
              {formatRupiah(summary.totalKredit)}
            </p>
          </div>
          <ArrowUpRight className="h-6 w-6 text-rose-600" />
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div>
            <p className="text-xs text-slate-500">Total Saldo Tabungan</p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {formatRupiah(summary.totalSaldo)}
            </p>
          </div>
          <Coins className="h-6 w-6 text-sky-600" />
        </div>
      </div>

      <div className="flex gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setTab("transaksi")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold ${
            tab === "transaksi"
              ? "bg-emerald-700 text-white"
              : "border border-slate-200 bg-white text-slate-600"
          }`}
        >
          <Coins className="h-4 w-4" /> Transaksi Tabungan
        </button>
        <button
          type="button"
          onClick={() => setTab("nasabah")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold ${
            tab === "nasabah"
              ? "bg-emerald-700 text-white"
              : "border border-slate-200 bg-white text-slate-600"
          }`}
        >
          <Users className="h-4 w-4" /> Daftar Nasabah
        </button>
      </div>

      {tab === "transaksi" ? (
        <div className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
              <h2 className="text-sm font-bold text-slate-900">Catat Setoran / Penarikan</h2>
              <form onSubmit={findSantri} className="mt-3 flex gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchSantri}
                    onChange={(e) => setSearchSantri(e.target.value)}
                    placeholder="Cari NIS / Nama Santri..."
                    className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  Cari
                </button>
              </form>

              {santriOptions.length > 0 && (
                <div className="mt-2 max-h-40 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-2">
                  {santriOptions.map((s) => (
                    <button
                      key={s.idSiswa}
                      type="button"
                      onClick={() => {
                        setSelectedSantri(s);
                        setSantriOptions([]);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-emerald-50"
                    >
                      <span>
                        <strong>{s.nmSiswa}</strong> ({s.nisSiswa})
                      </span>
                      <span className="font-semibold text-emerald-700">
                        {formatRupiah(s.saldo)}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {selectedSantri && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{selectedSantri.nmSiswa}</p>
                    <p className="text-slate-600">
                      NIS {selectedSantri.nisSiswa} · {selectedSantri.nmKelas ?? "-"} · Saldo:{" "}
                      <strong>{formatRupiah(selectedSantri.saldo)}</strong>
                    </p>
                  </div>
                  <Link
                    href={`/tabungan/cetak?idSiswa=${selectedSantri.idSiswa}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                  >
                    <Printer className="h-3.5 w-3.5" /> Cetak Buku
                  </Link>
                </div>
              )}

              <form onSubmit={submitTx} className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Jenis</label>
                    <select
                      value={txForm.jenis}
                      onChange={(e) =>
                        setTxForm({ ...txForm, jenis: e.target.value as "debit" | "kredit" })
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="debit">Setoran (Debit)</option>
                      <option value="kredit">Penarikan (Kredit)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Tanggal</label>
                    <input
                      type="date"
                      value={txForm.tanggal}
                      onChange={(e) => setTxForm({ ...txForm, tanggal: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Nominal (Rp)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={txForm.nominal}
                    onChange={(e) => setTxForm({ ...txForm, nominal: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Keterangan
                  </label>
                  <input
                    type="text"
                    maxLength={50}
                    value={txForm.keterangan}
                    onChange={(e) => setTxForm({ ...txForm, keterangan: e.target.value })}
                    placeholder="Mis. Nabung / Beli kitab"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" /> {submitting ? "Menyimpan..." : "Simpan Transaksi"}
                </button>
              </form>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-bold text-slate-900">Riwayat Transaksi Tabungan</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="date"
                    value={filterTgl1}
                    onChange={(e) => setFilterTgl1(e.target.value)}
                    aria-label="Dari tanggal"
                    className="rounded-lg border border-slate-300 px-2 py-1 text-xs"
                  />
                  <input
                    type="date"
                    value={filterTgl2}
                    onChange={(e) => setFilterTgl2(e.target.value)}
                    aria-label="Sampai tanggal"
                    className="rounded-lg border border-slate-300 px-2 py-1 text-xs"
                  />
                  <a
                    href={`/api/tabungan?tgl1=${encodeURIComponent(filterTgl1)}&tgl2=${encodeURIComponent(filterTgl2)}&export=xlsx`}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-800"
                  >
                    <Download className="h-3 w-3" /> Excel
                  </a>
                  <Link
                    href={`/tabungan/cetak?tgl1=${encodeURIComponent(filterTgl1)}&tgl2=${encodeURIComponent(filterTgl2)}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Printer className="h-3 w-3" /> Cetak
                  </Link>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2.5">Kode</th>
                      <th className="px-3 py-2.5">Tanggal</th>
                      <th className="px-3 py-2.5">Santri</th>
                      <th className="px-3 py-2.5">Debit</th>
                      <th className="px-3 py-2.5">Kredit</th>
                      <th className="px-3 py-2.5">Ket</th>
                      <th className="px-3 py-2.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {txRows.map((t) => (
                      <tr key={t.idTransaksi}>
                        <td className="px-3 py-2.5 font-mono font-semibold">{t.idTransaksi}</td>
                        <td className="px-3 py-2.5 text-slate-600">{t.tanggal}</td>
                        <td className="px-3 py-2.5">
                          <p className="font-semibold text-slate-900">
                            {t.nmSiswa ?? `ID ${t.idSiswa}`}
                          </p>
                          <p className="text-[11px] text-slate-400">{t.nmKelas ?? "-"}</p>
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-emerald-700">
                          {t.debit > 0 ? formatRupiah(t.debit) : "-"}
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-rose-700">
                          {t.kredit > 0 ? formatRupiah(t.kredit) : "-"}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">{t.keterangan || "-"}</td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            disabled={deletingId === t.idTransaksi}
                            onClick={() => void deleteTx(t.idTransaksi)}
                            className="rounded p-1 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative max-w-md flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={nasabahQuery}
                onChange={(e) => setNasabahQuery(e.target.value)}
                placeholder="Cari NIS atau nama nasabah..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm"
              />
            </div>
            <a
              href={`/api/tabungan?mode=nasabah&q=${encodeURIComponent(nasabahQuery)}&export=xlsx`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Download className="h-3.5 w-3.5" /> Export Saldo Excel
            </a>
          </div>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">NIS</th>
                    <th className="px-4 py-3">Nama Santri</th>
                    <th className="px-4 py-3">Kelas</th>
                    <th className="px-4 py-3">Saldo Tabungan</th>
                    <th className="px-4 py-3 text-right">Transaksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {nasabahRows.map((n) => (
                    <tr key={n.idSiswa} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-mono text-xs text-slate-600">
                        {n.nisSiswa}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">{n.nmSiswa}</td>
                      <td className="px-4 py-2.5 text-slate-600">{n.nmKelas ?? "-"}</td>
                      <td className="px-4 py-2.5 font-bold text-emerald-700">
                        {formatRupiah(n.saldo)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/tabungan/cetak?idSiswa=${n.idSiswa}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Printer className="h-3.5 w-3.5" /> Buku
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSantri(n);
                              setTab("transaksi");
                            }}
                            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            Setor / Tarik
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
