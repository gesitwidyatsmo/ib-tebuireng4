"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Layers, Pencil, Plus, Settings2, Trash2, Wallet } from "lucide-react";
import { formatRupiah } from "@/lib/format";

interface PosRow {
  idPosBayar: number;
  nmPosBayar: string | null;
  ketPosBayar: string | null;
  posUmum: number;
  posPmb: number;
  posKost: number;
}

interface TahunRow {
  idTahunAjaran: number;
  nmTahunAjaran: string | null;
  aktif: "Y" | "T" | null;
}

interface KelasRow {
  idKelas: number;
  nmKelas: string | null;
}

interface JenisRow {
  idJenisBayar: number;
  idPosBayar: number | null;
  nmPosBayar: string | null;
  idTahunAjaran: number | null;
  nmTahunAjaran: string | null;
  nmJenisBayar: string | null;
  tipeBayar: "bulanan" | "bebas" | null;
}

interface TarifBulananRow {
  idSiswa: number;
  nisSiswa: string | null;
  nmSiswa: string | null;
  nmKelas: string | null;
  jmlBulan: number;
  totalTagihan: number;
  tarifPerBulan: number;
  jmlLunas: number;
}

interface TarifBebasRow {
  idTagihanBebas: number;
  idSiswa: number;
  nisSiswa: string | null;
  nmSiswa: string | null;
  nmKelas: string | null;
  totalTagihan: number;
  statusBayar: "0" | "1" | "2";
}

export function JenisBayarClient() {
  const [tab, setTab] = useState<"jenis" | "pos">("jenis");
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [posList, setPosList] = useState<PosRow[]>([]);
  const [tahunList, setTahunList] = useState<TahunRow[]>([]);
  const [kelasList, setKelasList] = useState<KelasRow[]>([]);
  const [jenisList, setJenisList] = useState<JenisRow[]>([]);
  const [filterTahun, setFilterTahun] = useState<string>("all");

  // Pos modal
  const [posModal, setPosModal] = useState(false);
  const [editPosId, setEditPosId] = useState<number | null>(null);
  const [posForm, setPosForm] = useState({ nmPosBayar: "", ketPosBayar: "" });

  // Jenis modal
  const [jenisModal, setJenisModal] = useState(false);
  const [editJenisId, setEditJenisId] = useState<number | null>(null);
  const [jenisForm, setJenisForm] = useState({
    idPosBayar: "",
    idTahunAjaran: "",
    nmJenisBayar: "",
    tipeBayar: "bulanan" as "bulanan" | "bebas",
  });

  // Active Tarif Manager
  const [activeJenis, setActiveJenis] = useState<JenisRow | null>(null);
  const [tarifKelasFilter, setTarifKelasFilter] = useState("all");
  const [tarifRows, setTarifRows] = useState<Array<TarifBulananRow | TarifBebasRow>>([]);
  const [editStudentModal, setEditStudentModal] = useState<{
    idSiswa: number;
    nama: string | null;
    nominal: string;
  } | null>(null);
  const [genForm, setGenForm] = useState({
    idKelas: "",
    tarifPutra: "0",
    tarifPutri: "0",
    mode: "generate" as "generate" | "update_class",
  });

  const reloadAll = useCallback(async (tahunFilter: string) => {
    const [pRes, tRes, kRes, jRes] = await Promise.all([
      fetch("/api/keuangan/pos-bayar").then((r) => r.json()),
      fetch("/api/master/tahun-ajaran").then((r) => r.json()),
      fetch("/api/master/kelas").then((r) => r.json()),
      fetch(`/api/keuangan/jenis-bayar?tahun=${encodeURIComponent(tahunFilter)}`).then((r) =>
        r.json()
      ),
    ]);
    if (pRes.ok) setPosList(pRes.data ?? []);
    if (tRes.ok) setTahunList(tRes.data ?? []);
    if (kRes.ok) setKelasList(kRes.data ?? []);
    if (jRes.ok) setJenisList(jRes.data ?? []);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/keuangan/pos-bayar").then((r) => r.json()),
      fetch("/api/master/tahun-ajaran").then((r) => r.json()),
      fetch("/api/master/kelas").then((r) => r.json()),
      fetch(`/api/keuangan/jenis-bayar?tahun=${encodeURIComponent(filterTahun)}`).then((r) =>
        r.json()
      ),
    ]).then(([pRes, tRes, kRes, jRes]) => {
      if (!active) return;
      if (pRes.ok) setPosList(pRes.data ?? []);
      if (tRes.ok) setTahunList(tRes.data ?? []);
      if (kRes.ok) {
        setKelasList(kRes.data ?? []);
        setGenForm((prev) =>
          !prev.idKelas && kRes.data?.[0]
            ? { ...prev, idKelas: String(kRes.data[0].idKelas) }
            : prev
        );
      }
      if (jRes.ok) setJenisList(jRes.data ?? []);
    });
    return () => {
      active = false;
    };
  }, [filterTahun]);

  const loadTarifRows = useCallback(async (idJenis: number, idKelas: string) => {
    const res = await fetch(
      `/api/keuangan/tarif?idJenisBayar=${idJenis}&idKelas=${encodeURIComponent(idKelas)}`
    );
    const json = (await res.json()) as {
      ok: boolean;
      data?: Array<TarifBulananRow | TarifBebasRow>;
    };
    if (json.ok && json.data) setTarifRows(json.data);
  }, []);

  useEffect(() => {
    if (!activeJenis) return;
    let active = true;
    fetch(
      `/api/keuangan/tarif?idJenisBayar=${activeJenis.idJenisBayar}&idKelas=${encodeURIComponent(
        tarifKelasFilter
      )}`
    )
      .then((r) => r.json())
      .then((json: { ok: boolean; data?: Array<TarifBulananRow | TarifBebasRow> }) => {
        if (active && json.ok && json.data) setTarifRows(json.data);
      });
    return () => {
      active = false;
    };
  }, [activeJenis, tarifKelasFilter]);

  async function savePos(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/keuangan/pos-bayar", {
        method: editPosId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editPosId ? { idPosBayar: editPosId } : {}),
          ...posForm,
        }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        setPosModal(false);
        await reloadAll(filterTahun);
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setBusy(false);
    }
  }

  async function deletePos(id: number, name: string | null) {
    if (busy) return;
    if (!confirm(`Hapus pos bayar "${name ?? id}"?`)) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/keuangan/pos-bayar?id=${id}`, { method: "DELETE" });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) await reloadAll(filterTahun);
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setBusy(false);
    }
  }

  async function saveJenis(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/keuangan/jenis-bayar", {
        method: editJenisId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editJenisId ? { idJenisBayar: editJenisId } : {}),
          idPosBayar: Number(jenisForm.idPosBayar),
          idTahunAjaran: Number(jenisForm.idTahunAjaran),
          nmJenisBayar: jenisForm.nmJenisBayar,
          tipeBayar: jenisForm.tipeBayar,
        }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        setJenisModal(false);
        await reloadAll(filterTahun);
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setBusy(false);
    }
  }

  async function deleteJenis(id: number, name: string | null) {
    if (busy) return;
    if (!confirm(`Hapus jenis pembayaran "${name ?? id}"?`)) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/keuangan/jenis-bayar?id=${id}`, { method: "DELETE" });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) await reloadAll(filterTahun);
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerateTarif(e: FormEvent) {
    e.preventDefault();
    if (!activeJenis || !genForm.idKelas || busy) return;
    setBusy(true);
    setBanner(null);
    try {
      const action =
        genForm.mode === "update_class"
          ? "update_class"
          : activeJenis.tipeBayar === "bebas"
          ? "generate_bebas"
          : "generate_bulanan";

      const res = await fetch("/api/keuangan/tarif", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          ...(action === "update_class" ? { tipeBayar: activeJenis.tipeBayar ?? "bulanan" } : {}),
          idJenisBayar: activeJenis.idJenisBayar,
          idKelas: Number(genForm.idKelas),
          tarifPutra: Number(genForm.tarifPutra || 0),
          tarifPutri: Number(genForm.tarifPutri || 0),
        }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        await loadTarifRows(activeJenis.idJenisBayar, tarifKelasFilter);
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setBusy(false);
    }
  }

  async function submitStudentTarif(e: FormEvent) {
    e.preventDefault();
    if (!activeJenis || !editStudentModal || busy) return;
    const digits = editStudentModal.nominal.replace(/[^0-9]/g, "");
    if (!digits) {
      setBanner({ type: "err", text: "Nominal tarif wajib diisi dengan angka yang valid." });
      return;
    }
    const nominal = Number(digits);
    if (!Number.isFinite(nominal) || nominal < 0) {
      setBanner({ type: "err", text: "Nominal tarif tidak valid." });
      return;
    }

    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/keuangan/tarif", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_student",
          tipeBayar: activeJenis.tipeBayar ?? "bulanan",
          idJenisBayar: activeJenis.idJenisBayar,
          idSiswa: editStudentModal.idSiswa,
          nominal,
        }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        setEditStudentModal(null);
        await loadTarifRows(activeJenis.idJenisBayar, tarifKelasFilter);
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setBusy(false);
    }
  }

  async function deleteStudentTarif(idSiswa: number, nama: string | null) {
    if (!activeJenis || busy) return;
    if (!confirm(`Hapus tagihan belum lunas untuk santri "${nama ?? idSiswa}"?`)) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch(
        `/api/keuangan/tarif?tipe=${activeJenis.tipeBayar ?? "bulanan"}&idJenisBayar=${
          activeJenis.idJenisBayar
        }&idSiswa=${idSiswa}`,
        { method: "DELETE" }
      );
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) await loadTarifRows(activeJenis.idJenisBayar, tarifKelasFilter);
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setBusy(false);
    }
  }

  if (activeJenis) {
    const isBulanan = activeJenis.tipeBayar === "bulanan";
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={() => setActiveJenis(null)}
              className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Jenis Bayar
            </button>
            <h1 className="text-xl font-bold text-slate-900">
              Setting Tarif: {activeJenis.nmJenisBayar}
            </h1>
            <p className="text-xs text-slate-500">
              Pos: {activeJenis.nmPosBayar} · TA {activeJenis.nmTahunAjaran} · Tipe:{" "}
              <span className="uppercase font-semibold">{activeJenis.tipeBayar}</span>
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
          onSubmit={handleGenerateTarif}
          className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:grid-cols-5 sm:items-end"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Pilih Kelas</label>
            <select
              required
              value={genForm.idKelas}
              onChange={(e) => setGenForm({ ...genForm, idKelas: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {kelasList.map((k) => (
                <option key={k.idKelas} value={String(k.idKelas)}>
                  {k.nmKelas}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Tarif Putra {isBulanan ? "/ Bulan" : "(Total)"}
            </label>
            <input
              type="number"
              min={0}
              required
              value={genForm.tarifPutra}
              onChange={(e) => setGenForm({ ...genForm, tarifPutra: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Tarif Putri {isBulanan ? "/ Bulan" : "(Total)"}
            </label>
            <input
              type="number"
              min={0}
              required
              value={genForm.tarifPutri}
              onChange={(e) => setGenForm({ ...genForm, tarifPutri: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Aksi</label>
            <select
              value={genForm.mode}
              onChange={(e) =>
                setGenForm({ ...genForm, mode: e.target.value as "generate" | "update_class" })
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="generate">Buat Tagihan Baru</option>
              <option value="update_class">Update Tarif Belum Lunas</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            {busy ? "Memproses..." : "Terapkan Per Kelas"}
          </button>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Daftar Santri Terpasang Tarif ({tarifRows.length})
            </h2>
            <select
              value={tarifKelasFilter}
              onChange={(e) => setTarifKelasFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
            >
              <option value="all">Semua Kelas</option>
              {kelasList.map((k) => (
                <option key={k.idKelas} value={String(k.idKelas)}>
                  {k.nmKelas}
                </option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">NIS</th>
                  <th className="px-4 py-3">Nama Santri</th>
                  <th className="px-4 py-3">Kelas</th>
                  <th className="px-4 py-3">{isBulanan ? "Tarif / Bln" : "Total Tagihan"}</th>
                  <th className="px-4 py-3">{isBulanan ? "Lunas" : "Status"}</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tarifRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      Belum ada santri yang dibuatkan tagihan untuk jenis bayar ini.
                    </td>
                  </tr>
                ) : (
                  tarifRows.map((row) => {
                    const currentAmount = isBulanan
                      ? (row as TarifBulananRow).tarifPerBulan
                      : (row as TarifBebasRow).totalTagihan;
                    return (
                      <tr key={row.idSiswa} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-mono text-xs text-slate-600">
                          {row.nisSiswa}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-slate-900">{row.nmSiswa}</td>
                        <td className="px-4 py-2.5 text-slate-600">{row.nmKelas ?? "-"}</td>
                        <td className="px-4 py-2.5 font-semibold text-slate-800">
                          {formatRupiah(currentAmount)}
                        </td>
                        <td className="px-4 py-2.5 text-xs">
                          {isBulanan
                            ? `${(row as TarifBulananRow).jmlLunas} / ${
                                (row as TarifBulananRow).jmlBulan
                              } bln`
                            : (row as TarifBebasRow).statusBayar === "2"
                            ? "Lunas"
                            : (row as TarifBebasRow).statusBayar === "1"
                            ? "Cicilan"
                            : "Belum Bayar"}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                setEditStudentModal({
                                  idSiswa: row.idSiswa,
                                  nama: row.nmSiswa,
                                  nominal: String(currentAmount),
                                })
                              }
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                              title="Ubah Tarif"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => deleteStudentTarif(row.idSiswa, row.nmSiswa)}
                              className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                              title="Hapus Tagihan Belum Lunas"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {editStudentModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
              <h3 className="text-base font-bold text-slate-900">
                Ubah Tarif: {editStudentModal.nama ?? `ID ${editStudentModal.idSiswa}`}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Nominal baru berlaku untuk tagihan yang belum lunas.
              </p>
              <form onSubmit={submitStudentTarif} className="mt-4 space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Nominal Tarif Baru (Rp) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editStudentModal.nominal}
                    onChange={(e) =>
                      setEditStudentModal({ ...editStudentModal, nominal: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditStudentModal(null)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    {busy ? "Menyimpan..." : "Simpan"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Pos Bayar, Jenis Bayar &amp; Tarif</h1>
        <p className="text-xs text-slate-500">
          Atur kategori pos keuangan, jenis pembayaran per tahun ajaran, dan generate tagihan santri.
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

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("jenis")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === "jenis"
                ? "bg-emerald-700 text-white"
                : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            <Wallet className="h-4 w-4" /> Jenis Pembayaran
          </button>
          <button
            type="button"
            onClick={() => setTab("pos")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === "pos"
                ? "bg-emerald-700 text-white"
                : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            <Layers className="h-4 w-4" /> Pos Bayar
          </button>
        </div>

        {tab === "jenis" ? (
          <div className="flex items-center gap-2">
            <select
              value={filterTahun}
              onChange={(e) => setFilterTahun(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              <option value="all">Semua Tahun Ajaran</option>
              {tahunList.map((t) => (
                <option key={t.idTahunAjaran} value={String(t.idTahunAjaran)}>
                  {t.nmTahunAjaran} {t.aktif === "Y" ? "(Aktif)" : ""}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                setEditJenisId(null);
                setJenisForm({
                  idPosBayar: posList[0] ? String(posList[0].idPosBayar) : "",
                  idTahunAjaran:
                    tahunList.find((t) => t.aktif === "Y")?.idTahunAjaran.toString() ??
                    (tahunList[0] ? String(tahunList[0].idTahunAjaran) : ""),
                  nmJenisBayar: "",
                  tipeBayar: "bulanan",
                });
                setJenisModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Plus className="h-3.5 w-3.5" /> Tambah Jenis
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setEditPosId(null);
              setPosForm({ nmPosBayar: "", ketPosBayar: "" });
              setPosModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <Plus className="h-3.5 w-3.5" /> Tambah Pos Bayar
          </button>
        )}
      </div>

      {tab === "jenis" ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Pos Bayar</th>
                  <th className="px-4 py-3">Nama Pembayaran</th>
                  <th className="px-4 py-3">Tipe</th>
                  <th className="px-4 py-3">Tahun Ajaran</th>
                  <th className="px-4 py-3">Tarif</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jenisList.map((j) => (
                  <tr key={j.idJenisBayar} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-slate-600">{j.nmPosBayar}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{j.nmJenisBayar}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          j.tipeBayar === "bulanan"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-sky-50 text-sky-700"
                        }`}
                      >
                        {j.tipeBayar}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{j.nmTahunAjaran}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => {
                          setTarifKelasFilter("all");
                          setActiveJenis(j);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <Settings2 className="h-3.5 w-3.5" /> Setting Tarif
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditJenisId(j.idJenisBayar);
                            setJenisForm({
                              idPosBayar: String(j.idPosBayar ?? ""),
                              idTahunAjaran: String(j.idTahunAjaran ?? ""),
                              nmJenisBayar: j.nmJenisBayar ?? "",
                              tipeBayar: j.tipeBayar ?? "bulanan",
                            });
                            setJenisModal(true);
                          }}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteJenis(j.idJenisBayar, j.nmJenisBayar)}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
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
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Nama Pos Bayar</th>
                  <th className="px-4 py-3">Keterangan</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {posList.map((p) => (
                  <tr key={p.idPosBayar} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-xs text-slate-500">{p.idPosBayar}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{p.nmPosBayar}</td>
                    <td className="px-4 py-3 text-slate-600">{p.ketPosBayar || "-"}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditPosId(p.idPosBayar);
                            setPosForm({
                              nmPosBayar: p.nmPosBayar ?? "",
                              ketPosBayar: p.ketPosBayar ?? "",
                            });
                            setPosModal(true);
                          }}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deletePos(p.idPosBayar, p.nmPosBayar)}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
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
      )}

      {posModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              {editPosId ? "Edit Pos Bayar" : "Tambah Pos Bayar"}
            </h3>
            <form onSubmit={savePos} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Nama Pos *</label>
                <input
                  type="text"
                  required
                  value={posForm.nmPosBayar}
                  onChange={(e) => setPosForm({ ...posForm, nmPosBayar: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Keterangan</label>
                <input
                  type="text"
                  value={posForm.ketPosBayar}
                  onChange={(e) => setPosForm({ ...posForm, ketPosBayar: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPosModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {busy ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {jenisModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              {editJenisId ? "Edit Jenis Pembayaran" : "Tambah Jenis Pembayaran"}
            </h3>
            <form onSubmit={saveJenis} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Pos Bayar *</label>
                <select
                  required
                  value={jenisForm.idPosBayar}
                  onChange={(e) => setJenisForm({ ...jenisForm, idPosBayar: e.target.value })}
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
                  Tahun Ajaran *
                </label>
                <select
                  required
                  value={jenisForm.idTahunAjaran}
                  onChange={(e) => setJenisForm({ ...jenisForm, idTahunAjaran: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {tahunList.map((t) => (
                    <option key={t.idTahunAjaran} value={String(t.idTahunAjaran)}>
                      {t.nmTahunAjaran}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Nama Pembayaran *
                </label>
                <input
                  type="text"
                  required
                  value={jenisForm.nmJenisBayar}
                  onChange={(e) => setJenisForm({ ...jenisForm, nmJenisBayar: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Tipe Bayar *</label>
                <select
                  value={jenisForm.tipeBayar}
                  onChange={(e) =>
                    setJenisForm({
                      ...jenisForm,
                      tipeBayar: e.target.value as "bulanan" | "bebas",
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="bulanan">Bulanan (12 Bulan)</option>
                  <option value="bebas">Bebas / Angsuran</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setJenisModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {busy ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
