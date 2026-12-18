"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  IdCard,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { formatRupiah } from "@/lib/format";

interface SantriRow {
  idSiswa: number;
  nisSiswa: string | null;
  nisnSiswa: string | null;
  nmSiswa: string | null;
  jkSiswa: string | null;
  agamaSiswa: string | null;
  idKelas: number | null;
  nmKelas: string | null;
  statusSiswa: string | null;
  nmOrtu: string | null;
  alamatOrtu: string | null;
  noHpOrtu: string | null;
  noHpSiswa: string;
  pekerjaanortu: string;
  tahunmasuk: string;
  keterangan: string;
  saldo: number;
  namaPembinaKamar: string;
  nohpPembinaKamar: string;
  namaPembinaAsrama: string;
  nohpPembinaAsrama: string;
}

interface KelasOption {
  idKelas: number;
  nmKelas: string | null;
}

const EMPTY_FORM = {
  nisSiswa: "",
  nisnSiswa: "",
  nmSiswa: "",
  jkSiswa: "L",
  agamaSiswa: "Islam",
  idKelas: "",
  statusSiswa: "Aktif",
  password: "",
  nmOrtu: "",
  alamatOrtu: "",
  noHpOrtu: "",
  noHpSiswa: "",
  pekerjaanortu: "",
  tahunmasuk: String(new Date().getFullYear()),
  keterangan: "",
  namaPembinaKamar: "",
  nohpPembinaKamar: "",
  namaPembinaAsrama: "",
  nohpPembinaAsrama: "",
};

export function SantriClient() {
  const [rows, setRows] = useState<SantriRow[]>([]);
  const [kelasList, setKelasList] = useState<KelasOption[]>([]);
  const [q, setQ] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [idKelas, setIdKelas] = useState("all");
  const [statusSiswa, setStatusSiswa] = useState("Aktif");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importErrors, setImportErrors] = useState<string[]>([]);

  const fetchSantri = useCallback(async () => {
    const params = new URLSearchParams({
      q,
      idKelas,
      statusSiswa,
      page: String(page),
      limit: "25",
    });
    const res = await fetch(`/api/master/santri?${params.toString()}`);
    return (await res.json()) as {
      ok: boolean;
      data?: SantriRow[];
      pagination?: { total: number; totalPages: number };
    };
  }, [q, idKelas, statusSiswa, page]);

  const loadSantri = useCallback(async () => {
    setLoading(true);
    try {
      const json = await fetchSantri();
      if (json.ok && json.data) {
        setRows(json.data);
        setTotal(json.pagination?.total ?? json.data.length);
        setTotalPages(json.pagination?.totalPages ?? 1);
      }
    } finally {
      setLoading(false);
    }
  }, [fetchSantri]);

  useEffect(() => {
    let active = true;
    fetch("/api/master/kelas")
      .then((res) => res.json())
      .then((json: { ok: boolean; data?: KelasOption[] }) => {
        if (active && json.ok && json.data) {
          setKelasList(json.data);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchSantri()
      .then((json) => {
        if (!active) return;
        if (json.ok && json.data) {
          setRows(json.data);
          setTotal(json.pagination?.total ?? json.data.length);
          setTotalPages(json.pagination?.totalPages ?? 1);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchSantri]);

  function openAdd() {
    setEditId(null);
    setForm({
      ...EMPTY_FORM,
      idKelas: kelasList[0] ? String(kelasList[0].idKelas) : "",
    });
    setModalOpen(true);
  }

  function openEdit(row: SantriRow) {
    setEditId(row.idSiswa);
    setForm({
      nisSiswa: row.nisSiswa ?? "",
      nisnSiswa: row.nisnSiswa ?? "",
      nmSiswa: row.nmSiswa ?? "",
      jkSiswa: row.jkSiswa ?? "L",
      agamaSiswa: row.agamaSiswa ?? "Islam",
      idKelas: row.idKelas ? String(row.idKelas) : "",
      statusSiswa: row.statusSiswa ?? "Aktif",
      password: "",
      nmOrtu: row.nmOrtu ?? "",
      alamatOrtu: row.alamatOrtu ?? "",
      noHpOrtu: row.noHpOrtu ?? "",
      noHpSiswa: row.noHpSiswa ?? "",
      pekerjaanortu: row.pekerjaanortu ?? "",
      tahunmasuk: row.tahunmasuk ?? "",
      keterangan: row.keterangan ?? "",
      namaPembinaKamar: row.namaPembinaKamar ?? "",
      nohpPembinaKamar: row.nohpPembinaKamar ?? "",
      namaPembinaAsrama: row.namaPembinaAsrama ?? "",
      nohpPembinaAsrama: row.nohpPembinaAsrama ?? "",
    });
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    const res = await fetch("/api/master/santri", {
      method: editId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(editId ? { idSiswa: editId } : {}),
        ...form,
        idKelas: Number(form.idKelas),
      }),
    });
    const json = (await res.json()) as { ok: boolean; message?: string };
    setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
    if (json.ok) {
      setModalOpen(false);
      await loadSantri();
    }
  }

  async function handleDelete(id: number, name: string | null) {
    if (!confirm(`Hapus santri "${name ?? id}"?`)) return;
    setBanner(null);
    const res = await fetch(`/api/master/santri?id=${id}`, { method: "DELETE" });
    const json = (await res.json()) as { ok: boolean; message?: string };
    setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
    if (json.ok) await loadSantri();
  }

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    setPage(1);
    setQ(searchInput);
  }

  async function handleImportExcel(e: FormEvent) {
    e.preventDefault();
    if (!importFile) return;
    setImporting(true);
    setImportErrors([]);
    setBanner(null);
    try {
      const fd = new FormData();
      fd.append("file", importFile);
      const res = await fetch("/api/master/santri/excel", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as {
        ok: boolean;
        message?: string;
        errors?: string[];
      };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.errors && json.errors.length > 0) {
        setImportErrors(json.errors);
      }
      if (json.ok) {
        await loadSantri();
        if (!json.errors?.length) {
          setImportModalOpen(false);
          setImportFile(null);
        }
      }
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Data Santri</h1>
          <p className="text-xs text-slate-500">
            Total {total.toLocaleString("id-ID")} santri sesuai filter.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setImportErrors([]);
              setImportFile(null);
              setImportModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-3.5 w-3.5 text-emerald-700" /> Import Excel
          </button>
          <a
            href={`/api/master/santri/excel?q=${encodeURIComponent(q)}&idKelas=${encodeURIComponent(
              idKelas
            )}&statusSiswa=${encodeURIComponent(statusSiswa)}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-emerald-700" /> Export Excel
          </a>
          <Link
            href={`/master/santri/cetak?mode=kartu&idKelas=${encodeURIComponent(
              idKelas
            )}&statusSiswa=${encodeURIComponent(statusSiswa)}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <IdCard className="h-3.5 w-3.5 text-sky-700" /> Cetak Kartu
          </Link>
          <Link
            href={`/master/santri/cetak?mode=daftar&idKelas=${encodeURIComponent(
              idKelas
            )}&statusSiswa=${encodeURIComponent(statusSiswa)}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5 text-slate-700" /> Cetak Daftar
          </Link>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <Plus className="h-4 w-4" />
            Tambah Santri
          </button>
        </div>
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

      <form
        onSubmit={handleSearchSubmit}
        className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
      >
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari NIS, NISN, nama santri, atau wali..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={idKelas}
          onChange={(e) => {
            setPage(1);
            setIdKelas(e.target.value);
          }}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="all">Semua Kelas</option>
          {kelasList.map((k) => (
            <option key={k.idKelas} value={String(k.idKelas)}>
              {k.nmKelas}
            </option>
          ))}
        </select>
        <select
          value={statusSiswa}
          onChange={(e) => {
            setPage(1);
            setStatusSiswa(e.target.value);
          }}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="all">Semua Status</option>
          <option value="Aktif">Aktif</option>
          <option value="Lulus">Lulus</option>
          <option value="Non Aktif">Non Aktif</option>
          <option value="Pindah">Pindah</option>
          <option value="Drop Out">Drop Out</option>
        </select>
        <button
          type="submit"
          className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Cari
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">NIS</th>
                <th className="px-4 py-3">Nama Santri</th>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3">Wali / No HP</th>
                <th className="px-4 py-3">Saldo Tabungan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    Memuat data santri...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    Data santri tidak ditemukan.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.idSiswa} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{r.nisSiswa}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{r.nmSiswa}</p>
                      <p className="text-[11px] text-slate-400">
                        {r.jkSiswa === "P" ? "Putri" : "Putra"} · Masuk {r.tahunmasuk || "-"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{r.nmKelas ?? "-"}</td>
                    <td className="px-4 py-3">
                      <p className="text-slate-700">{r.nmOrtu || "-"}</p>
                      <p className="text-[11px] text-slate-400">{r.noHpOrtu || "-"}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {formatRupiah(r.saldo)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          r.statusSiswa === "Aktif"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {r.statusSiswa}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(r)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                          title="Edit"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(r.idSiswa, r.nmSiswa)}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Hapus"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-600">
          <span>
            Halaman {page} dari {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              {editId ? "Edit Data Santri" : "Tambah Santri Baru"}
            </h3>
            <form onSubmit={handleSave} className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">NIS *</label>
                <input
                  type="text"
                  required
                  value={form.nisSiswa}
                  onChange={(e) => setForm({ ...form, nisSiswa: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">NISN</label>
                <input
                  type="text"
                  value={form.nisnSiswa}
                  onChange={(e) => setForm({ ...form, nisnSiswa: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">Nama Santri *</label>
                <input
                  type="text"
                  required
                  value={form.nmSiswa}
                  onChange={(e) => setForm({ ...form, nmSiswa: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Jenis Kelamin</label>
                <select
                  value={form.jkSiswa}
                  onChange={(e) => setForm({ ...form, jkSiswa: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="L">Laki-laki (L)</option>
                  <option value="P">Perempuan (P)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Kelas *</label>
                <select
                  required
                  value={form.idKelas}
                  onChange={(e) => setForm({ ...form, idKelas: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">-- Pilih Kelas --</option>
                  {kelasList.map((k) => (
                    <option key={k.idKelas} value={String(k.idKelas)}>
                      {k.nmKelas}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Status</label>
                <select
                  value={form.statusSiswa}
                  onChange={(e) => setForm({ ...form, statusSiswa: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Non Aktif">Non Aktif</option>
                  <option value="Pindah">Pindah</option>
                  <option value="Drop Out">Drop Out</option>
                  <option value="Lulus">Lulus</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {editId ? "Password Baru (kosongkan jika tetap)" : "Password (default = NIS)"}
                </label>
                <input
                  type="text"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Nama Wali / Ortu</label>
                <input
                  type="text"
                  value={form.nmOrtu}
                  onChange={(e) => setForm({ ...form, nmOrtu: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">No HP Wali</label>
                <input
                  type="text"
                  value={form.noHpOrtu}
                  onChange={(e) => setForm({ ...form, noHpOrtu: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Pembina Asrama</label>
                <input
                  type="text"
                  value={form.namaPembinaAsrama}
                  onChange={(e) => setForm({ ...form, namaPembinaAsrama: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">No HP Pembina Asrama</label>
                <input
                  type="text"
                  value={form.nohpPembinaAsrama}
                  onChange={(e) => setForm({ ...form, nohpPembinaAsrama: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Tahun Masuk</label>
                <input
                  type="text"
                  maxLength={4}
                  value={form.tahunmasuk}
                  onChange={(e) => setForm({ ...form, tahunmasuk: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Keterangan (KIP/dll)</label>
                <input
                  type="text"
                  value={form.keterangan}
                  onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  Simpan Data Santri
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {importModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
                <h3 className="text-base font-bold text-slate-900">Import Data Santri (Excel)</h3>
              </div>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs text-slate-600">
              <p>
                Unduh template Excel terlebih dahulu agar urutan kolom dan nama kelas sesuai dengan
                sistem. Password awal santri baru otomatis diset sama dengan NIS (terenkripsi
                bcrypt).
              </p>
              <a
                href="/api/master/santri/excel?mode=template"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                <Download className="h-3.5 w-3.5" /> Unduh Template Santri (.xlsx)
              </a>
            </div>
            <form onSubmit={handleImportExcel} className="mt-4 space-y-3">
              <input
                type="file"
                accept=".xlsx"
                required
                onChange={(e) => setImportFile(e.target.files?.[0] ?? null)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              {importErrors.length > 0 && (
                <div className="max-h-32 overflow-y-auto rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-800">
                  <p className="font-semibold">Catatan baris yang dilewati:</p>
                  <ul className="mt-1 list-disc pl-4">
                    {importErrors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={importing || !importFile}
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {importing ? "Mengimpor..." : "Proses Import"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
