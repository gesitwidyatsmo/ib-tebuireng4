"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus, Receipt, Trash2, X } from "lucide-react";
import { formatRupiah } from "@/lib/format";

interface HutangRow {
  idHutangtoko: string;
  hutangke: string;
  tanggal: string;
  ket: string;
  nominal: number;
  sisa: number;
}

interface AngsuranRow {
  idAngsurantoko: string;
  idHutangtoko: string;
  tanggal: string;
  angsuran: number;
  keterangan: string;
}

export function HutangTokoClient() {
  const [rows, setRows] = useState<HutangRow[]>([]);
  const [totalSisa, setTotalSisa] = useState(0);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [form, setForm] = useState({
    hutangke: "",
    ket: "",
    nominal: "",
    tanggal: new Date().toISOString().slice(0, 10),
  });

  const [activeHutang, setActiveHutang] = useState<HutangRow | null>(null);
  const [angsuranList, setAngsuranList] = useState<AngsuranRow[]>([]);
  const [angsuranForm, setAngsuranForm] = useState({
    angsuran: "",
    keterangan: "",
    tanggal: new Date().toISOString().slice(0, 10),
  });

  const loadList = useCallback(async () => {
    const res = await fetch("/api/keuangan/hutang-toko");
    const json = (await res.json()) as {
      ok: boolean;
      data?: HutangRow[];
      totalSisa?: number;
    };
    if (json.ok) {
      setRows(json.data ?? []);
      setTotalSisa(json.totalSisa ?? 0);
    }
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    const res = await fetch(`/api/keuangan/hutang-toko?id=${encodeURIComponent(id)}`);
    const json = (await res.json()) as {
      ok: boolean;
      hutang?: HutangRow;
      angsuran?: AngsuranRow[];
    };
    if (json.ok && json.hutang) {
      setActiveHutang(json.hutang);
      setAngsuranList(json.angsuran ?? []);
      setAngsuranForm((prev) => ({
        ...prev,
        angsuran: String(json.hutang?.sisa ?? 0),
      }));
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/keuangan/hutang-toko")
      .then((r) => r.json())
      .then((json: { ok: boolean; data?: HutangRow[]; totalSisa?: number }) => {
        if (!active || !json.ok) return;
        setRows(json.data ?? []);
        setTotalSisa(json.totalSisa ?? 0);
      });
    return () => {
      active = false;
    };
  }, []);

  async function submitHutang(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/keuangan/hutang-toko", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_hutang",
          ...form,
          nominal: Number(form.nominal || 0),
        }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        setForm({
          hutangke: "",
          ket: "",
          nominal: "",
          tanggal: new Date().toISOString().slice(0, 10),
        });
        await loadList();
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setBusy(false);
    }
  }

  async function deleteHutang(id: string) {
    if (busy) return;
    if (!confirm(`Hapus hutang ${id} beserta seluruh angsurannya?`)) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/keuangan/hutang-toko?type=hutang&id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        if (activeHutang?.idHutangtoko === id) {
          setActiveHutang(null);
          setAngsuranList([]);
        }
        await loadList();
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setBusy(false);
    }
  }

  async function submitAngsuran(e: FormEvent) {
    e.preventDefault();
    if (!activeHutang || busy) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/keuangan/hutang-toko", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_angsuran",
          idHutangtoko: activeHutang.idHutangtoko,
          angsuran: Number(angsuranForm.angsuran || 0),
          keterangan: angsuranForm.keterangan,
          tanggal: angsuranForm.tanggal,
        }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        setAngsuranForm({
          angsuran: "",
          keterangan: "",
          tanggal: new Date().toISOString().slice(0, 10),
        });
        await Promise.all([loadDetail(activeHutang.idHutangtoko), loadList()]);
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setBusy(false);
    }
  }

  async function deleteAngsuran(id: string) {
    if (!activeHutang || busy || !confirm(`Hapus angsuran ${id}?`)) return;
    setBusy(true);
    try {
      const res = await fetch(
        `/api/keuangan/hutang-toko?type=angsuran&id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        await Promise.all([loadDetail(activeHutang.idHutangtoko), loadList()]);
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Hutang Toko &amp; Angsuran</h1>
          <p className="text-xs text-slate-500">
            Total sisa hutang toko saat ini:{" "}
            <strong className="text-rose-700">{formatRupiah(totalSisa)}</strong>
          </p>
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
        onSubmit={submitHutang}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:grid-cols-5 sm:items-end"
      >
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Hutang Ke *</label>
          <input
            type="text"
            required
            value={form.hutangke}
            onChange={(e) => setForm({ ...form, hutangke: e.target.value })}
            placeholder="Mis. Toko Bangunan"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Nama Peminjam / Ket *</label>
          <input
            type="text"
            required
            value={form.ket}
            onChange={(e) => setForm({ ...form, ket: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Nominal (Rp) *</label>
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
          <label className="mb-1 block text-xs font-medium text-slate-700">Tanggal</label>
          <input
            type="date"
            value={form.tanggal}
            onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" /> {busy ? "Menyimpan..." : "Simpan Hutang"}
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Kode</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Hutang Ke</th>
                <th className="px-4 py-3">Peminjam / Ket</th>
                <th className="px-4 py-3">Nominal</th>
                <th className="px-4 py-3">Sisa</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.idHutangtoko} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">
                    {r.idHutangtoko}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{r.tanggal}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">{r.hutangke}</td>
                  <td className="px-4 py-3 text-slate-600">{r.ket}</td>
                  <td className="px-4 py-3 text-slate-700">{formatRupiah(r.nominal)}</td>
                  <td className="px-4 py-3 font-bold text-rose-700">{formatRupiah(r.sisa)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => void loadDetail(r.idHutangtoko)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <Receipt className="h-3.5 w-3.5" /> Angsuran
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void deleteHutang(r.idHutangtoko)}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {activeHutang && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Angsuran {activeHutang.idHutangtoko} — {activeHutang.hutangke}
                </h3>
                <p className="text-xs text-slate-500">
                  Nominal: {formatRupiah(activeHutang.nominal)} · Sisa:{" "}
                  <strong className="text-rose-700">{formatRupiah(activeHutang.sisa)}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveHutang(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {activeHutang.sisa > 0 && (
              <form
                onSubmit={submitAngsuran}
                className="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3"
              >
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Nominal Angsuran
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={activeHutang.sisa}
                    required
                    value={angsuranForm.angsuran}
                    onChange={(e) =>
                      setAngsuranForm({ ...angsuranForm, angsuran: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Tanggal</label>
                  <input
                    type="date"
                    value={angsuranForm.tanggal}
                    onChange={(e) =>
                      setAngsuranForm({ ...angsuranForm, tanggal: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Keterangan
                  </label>
                  <input
                    type="text"
                    value={angsuranForm.keterangan}
                    onChange={(e) =>
                      setAngsuranForm({ ...angsuranForm, keterangan: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-3 flex justify-end">
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    {busy ? "Menyimpan..." : "Catat Angsuran"}
                  </button>
                </div>
              </form>
            )}

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Kode</th>
                    <th className="px-3 py-2">Tanggal</th>
                    <th className="px-3 py-2">Angsuran</th>
                    <th className="px-3 py-2">Keterangan</th>
                    <th className="px-3 py-2 text-right">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {angsuranList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-4 text-center text-slate-400">
                        Belum ada angsuran.
                      </td>
                    </tr>
                  ) : (
                    angsuranList.map((a) => (
                      <tr key={a.idAngsurantoko}>
                        <td className="px-3 py-2 font-mono font-semibold">{a.idAngsurantoko}</td>
                        <td className="px-3 py-2">{a.tanggal}</td>
                        <td className="px-3 py-2 font-semibold">{formatRupiah(a.angsuran)}</td>
                        <td className="px-3 py-2">{a.keterangan || "-"}</td>
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void deleteAngsuran(a.idAngsurantoko)}
                            className="rounded p-1 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
