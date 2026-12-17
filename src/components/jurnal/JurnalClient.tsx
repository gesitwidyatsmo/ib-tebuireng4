"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowDownLeft, ArrowUpRight, Pencil, Plus, Trash2, Wallet } from "lucide-react";
import { formatRupiah } from "@/lib/format";

interface JurnalRow {
  id: number;
  idPosBayar: number;
  nmPosBayar: string | null;
  idThnAjaran: number | null;
  nmTahunAjaran: string | null;
  tgl: string | null;
  ket: string | null;
  kategori: string | null;
  penerimaan: number | null;
  pengeluaran: number | null;
}

interface PosOption {
  idPosBayar: number;
  nmPosBayar: string | null;
}

interface TahunOption {
  idTahunAjaran: number;
  nmTahunAjaran: string | null;
  aktif: "Y" | "T" | null;
}

interface JurnalClientProps {
  type: "umum" | "pmb" | "kos";
  title: string;
  subtitle: string;
}

export function JurnalClient({ type, title, subtitle }: JurnalClientProps) {
  const [rows, setRows] = useState<JurnalRow[]>([]);
  const [posList, setPosList] = useState<PosOption[]>([]);
  const [tahunList, setTahunList] = useState<TahunOption[]>([]);
  const [summary, setSummary] = useState({ totalMasuk: 0, totalKeluar: 0, saldo: 0 });
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [filterTahun, setFilterTahun] = useState("all");
  const [tglDari, setTglDari] = useState("");
  const [tglSampai, setTglSampai] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({
    idPosBayar: "",
    idThnAjaran: "",
    tgl: new Date().toISOString().slice(0, 10),
    ket: "",
    kategori: "Pemasukan",
    jenisTransaksi: "masuk" as "masuk" | "keluar",
    nominal: "",
  });

  const buildQuery = useCallback(
    (tahun: string, dari: string, sampai: string) => {
      const p = new URLSearchParams({ type, tahun });
      if (dari) p.set("dari", dari);
      if (sampai) p.set("sampai", sampai);
      return `/api/jurnal?${p.toString()}`;
    },
    [type]
  );

  const reloadData = useCallback(async () => {
    const res = await fetch(buildQuery(filterTahun, tglDari, tglSampai));
    const json = (await res.json()) as {
      ok: boolean;
      data?: JurnalRow[];
      summary?: { totalMasuk: number; totalKeluar: number; saldo: number };
    };
    if (json.ok) {
      setRows(json.data ?? []);
      if (json.summary) setSummary(json.summary);
    }
  }, [buildQuery, filterTahun, tglDari, tglSampai]);

  useEffect(() => {
    let active = true;
    fetch(buildQuery(filterTahun, tglDari, tglSampai))
      .then((r) => r.json())
      .then(
        (json: {
          ok: boolean;
          data?: JurnalRow[];
          posList?: PosOption[];
          tahunList?: TahunOption[];
          summary?: { totalMasuk: number; totalKeluar: number; saldo: number };
        }) => {
          if (!active || !json.ok) return;
          setRows(json.data ?? []);
          if (json.posList) setPosList(json.posList);
          if (json.tahunList) setTahunList(json.tahunList);
          if (json.summary) setSummary(json.summary);
        }
      );
    return () => {
      active = false;
    };
  }, [buildQuery, filterTahun, tglDari, tglSampai]);

  function openAdd() {
    setEditId(null);
    const activeTahun = tahunList.find((t) => t.aktif === "Y")?.idTahunAjaran ?? tahunList[0]?.idTahunAjaran;
    setForm({
      idPosBayar: posList[0] ? String(posList[0].idPosBayar) : "",
      idThnAjaran: activeTahun ? String(activeTahun) : "",
      tgl: new Date().toISOString().slice(0, 10),
      ket: "",
      kategori: "",
      jenisTransaksi: "masuk",
      nominal: "",
    });
    setModalOpen(true);
  }

  function openEdit(row: JurnalRow) {
    setEditId(row.id);
    const masuk = Number(row.penerimaan ?? 0);
    const keluar = Number(row.pengeluaran ?? 0);
    setForm({
      idPosBayar: String(row.idPosBayar),
      idThnAjaran: String(row.idThnAjaran ?? ""),
      tgl: row.tgl ?? new Date().toISOString().slice(0, 10),
      ket: row.ket ?? "",
      kategori: row.kategori ?? "",
      jenisTransaksi: keluar > masuk ? "keluar" : "masuk",
      nominal: String(keluar > masuk ? keluar : masuk),
    });
    setModalOpen(true);
  }

  async function saveJurnal(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    const nom = Number(form.nominal || 0);
    const res = await fetch("/api/jurnal", {
      method: editId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(editId ? { id: editId } : {}),
        type,
        idPosBayar: Number(form.idPosBayar),
        idThnAjaran: Number(form.idThnAjaran),
        tgl: form.tgl,
        ket: form.ket,
        kategori: form.kategori,
        penerimaan: form.jenisTransaksi === "masuk" ? nom : 0,
        pengeluaran: form.jenisTransaksi === "keluar" ? nom : 0,
      }),
    });
    const json = (await res.json()) as { ok: boolean; message?: string };
    setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
    if (json.ok) {
      setModalOpen(false);
      await reloadData();
    }
  }

  async function deleteRow(id: number) {
    if (!confirm("Hapus catatan jurnal ini?")) return;
    setBanner(null);
    const res = await fetch(`/api/jurnal?type=${type}&id=${id}`, { method: "DELETE" });
    const json = (await res.json()) as { ok: boolean; message?: string };
    setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
    if (json.ok) await reloadData();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{title}</h1>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
        >
          <Plus className="h-4 w-4" /> Tambah Transaksi
        </button>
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
            <p className="text-xs text-slate-500">Total Penerimaan</p>
            <p className="mt-1 text-lg font-bold text-emerald-700">
              {formatRupiah(summary.totalMasuk)}
            </p>
          </div>
          <ArrowDownLeft className="h-6 w-6 text-emerald-600" />
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div>
            <p className="text-xs text-slate-500">Total Pengeluaran</p>
            <p className="mt-1 text-lg font-bold text-rose-700">
              {formatRupiah(summary.totalKeluar)}
            </p>
          </div>
          <ArrowUpRight className="h-6 w-6 text-rose-600" />
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div>
            <p className="text-xs text-slate-500">Saldo Bersih</p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {formatRupiah(summary.saldo)}
            </p>
          </div>
          <Wallet className="h-6 w-6 text-sky-600" />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <select
          value={filterTahun}
          onChange={(e) => setFilterTahun(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
        >
          <option value="all">Semua Tahun Ajaran</option>
          {tahunList.map((t) => (
            <option key={t.idTahunAjaran} value={String(t.idTahunAjaran)}>
              TA {t.nmTahunAjaran}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={tglDari}
          onChange={(e) => setTglDari(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
        />
        <span className="text-xs text-slate-400">s/d</span>
        <input
          type="date"
          value={tglSampai}
          onChange={(e) => setTglSampai(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Pos / TA</th>
                <th className="px-4 py-3">Keterangan</th>
                <th className="px-4 py-3">Penerimaan</th>
                <th className="px-4 py-3">Pengeluaran</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    Belum ada transaksi pada filter ini.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-xs text-slate-600">{r.tgl ?? "-"}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{r.nmPosBayar ?? "-"}</p>
                      <p className="text-[11px] text-slate-400">{r.nmTahunAjaran ?? "-"}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-800">{r.ket}</p>
                      {r.kategori && <p className="text-[11px] text-slate-400">{r.kategori}</p>}
                    </td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">
                      {Number(r.penerimaan ?? 0) > 0 ? formatRupiah(r.penerimaan) : "-"}
                    </td>
                    <td className="px-4 py-3 font-semibold text-rose-700">
                      {Number(r.pengeluaran ?? 0) > 0 ? formatRupiah(r.pengeluaran) : "-"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(r)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteRow(r.id)}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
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
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              {editId ? "Edit Catatan Jurnal" : "Tambah Catatan Jurnal"}
            </h3>
            <form onSubmit={saveJurnal} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Tanggal</label>
                  <input
                    type="date"
                    required
                    value={form.tgl}
                    onChange={(e) => setForm({ ...form, tgl: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Jenis</label>
                  <select
                    value={form.jenisTransaksi}
                    onChange={(e) =>
                      setForm({ ...form, jenisTransaksi: e.target.value as "masuk" | "keluar" })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="masuk">Penerimaan (+)</option>
                    <option value="keluar">Pengeluaran (-)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Pos Bayar</label>
                  <select
                    required
                    value={form.idPosBayar}
                    onChange={(e) => setForm({ ...form, idPosBayar: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {posList.map((p) => (
                      <option key={p.idPosBayar} value={String(p.idPosBayar)}>
                        {p.nmPosBayar}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Tahun Ajaran
                  </label>
                  <select
                    required
                    value={form.idThnAjaran}
                    onChange={(e) => setForm({ ...form, idThnAjaran: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {tahunList.map((t) => (
                      <option key={t.idTahunAjaran} value={String(t.idTahunAjaran)}>
                        {t.nmTahunAjaran}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Nominal (Rp)</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={form.nominal}
                  onChange={(e) => setForm({ ...form, nominal: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Keterangan *</label>
                <input
                  type="text"
                  required
                  value={form.ket}
                  onChange={(e) => setForm({ ...form, ket: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Kategori (opsional)
                </label>
                <input
                  type="text"
                  value={form.kategori}
                  onChange={(e) => setForm({ ...form, kategori: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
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
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
