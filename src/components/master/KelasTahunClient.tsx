"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  GraduationCap,
  Layers,
  Pencil,
  Plus,
  Trash2,
  XCircle,
} from "lucide-react";
import { formatRupiah } from "@/lib/format";

interface KelasRow {
  idKelas: number;
  nmKelas: string | null;
  ketKelas: string | null;
  biayaDaftarBaru: number;
  biayaDaftarNaikunit: number;
  totalSantriAktif: number;
}

interface TahunRow {
  idTahunAjaran: number;
  nmTahunAjaran: string | null;
  aktif: "Y" | "T" | null;
  thnajaran: string | null;
}

interface BatchStudent {
  idSiswa: number;
  nisSiswa: string | null;
  nmSiswa: string | null;
  nmKelas: string | null;
  statusSiswa: string | null;
}

type TabKey = "kelas" | "tahun" | "kenaikan" | "kelulusan";

export function KelasTahunClient() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("kelas");
  const [kelasList, setKelasList] = useState<KelasRow[]>([]);
  const [tahunList, setTahunList] = useState<TahunRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Kelas modal/form
  const [kelasModal, setKelasModal] = useState(false);
  const [editKelasId, setEditKelasId] = useState<number | null>(null);
  const [nmKelas, setNmKelas] = useState("");
  const [ketKelas, setKetKelas] = useState("");
  const [biayaBaru, setBiayaBaru] = useState("0");
  const [biayaNaik, setBiayaNaik] = useState("0");

  // Tahun modal/form
  const [tahunModal, setTahunModal] = useState(false);
  const [editTahunId, setEditTahunId] = useState<number | null>(null);
  const [nmTahunAjaran, setNmTahunAjaran] = useState("");
  const [thnajaran, setThnajaran] = useState("");
  const [aktifBaru, setAktifBaru] = useState<"Y" | "T">("T");

  // Kenaikan / Kelulusan state
  const [sourceKelasId, setSourceKelasId] = useState<string>("all");
  const [targetKelasId, setTargetKelasId] = useState<string>("");
  const [batchStudents, setBatchStudents] = useState<BatchStudent[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [loadingBatch, setLoadingBatch] = useState(false);

  const fetchMaster = useCallback(async () => {
    const [kRes, tRes] = await Promise.all([
      fetch("/api/master/kelas"),
      fetch("/api/master/tahun-ajaran"),
    ]);
    const kJson = (await kRes.json()) as { ok: boolean; data?: KelasRow[] };
    const tJson = (await tRes.json()) as { ok: boolean; data?: TahunRow[] };
    return { kJson, tJson };
  }, []);

  const loadMaster = useCallback(async () => {
    setLoading(true);
    try {
      const { kJson, tJson } = await fetchMaster();
      if (kJson.ok && kJson.data) {
        setKelasList(kJson.data);
        if (!targetKelasId && kJson.data.length > 0) {
          setTargetKelasId(String(kJson.data[0].idKelas));
        }
      }
      if (tJson.ok && tJson.data) {
        setTahunList(tJson.data);
      }
    } finally {
      setLoading(false);
    }
  }, [fetchMaster, targetKelasId]);

  useEffect(() => {
    let active = true;
    fetchMaster()
      .then(({ kJson, tJson }) => {
        if (!active) return;
        if (kJson.ok && kJson.data) {
          setKelasList(kJson.data);
          setTargetKelasId((prev) =>
            !prev && kJson.data && kJson.data.length > 0 ? String(kJson.data[0].idKelas) : prev
          );
        }
        if (tJson.ok && tJson.data) {
          setTahunList(tJson.data);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchMaster]);

  const fetchBatchStudents = useCallback(async (kelasFilter: string) => {
    const params = new URLSearchParams({
      statusSiswa: "Aktif",
      limit: "200",
      idKelas: kelasFilter,
    });
    const res = await fetch(`/api/master/santri?${params.toString()}`);
    return (await res.json()) as { ok: boolean; data?: BatchStudent[] };
  }, []);

  const loadBatchStudents = useCallback(
    async (kelasFilter: string) => {
      setLoadingBatch(true);
      setSelectedIds([]);
      try {
        const json = await fetchBatchStudents(kelasFilter);
        if (json.ok && json.data) {
          setBatchStudents(json.data);
        }
      } finally {
        setLoadingBatch(false);
      }
    },
    [fetchBatchStudents]
  );

  useEffect(() => {
    if (tab !== "kenaikan" && tab !== "kelulusan") return;
    let active = true;
    fetchBatchStudents(sourceKelasId)
      .then((json) => {
        if (!active) return;
        setSelectedIds([]);
        if (json.ok && json.data) {
          setBatchStudents(json.data);
        }
      })
      .finally(() => {
        if (active) setLoadingBatch(false);
      });
    return () => {
      active = false;
    };
  }, [tab, sourceKelasId, fetchBatchStudents]);

  function openAddKelas() {
    setEditKelasId(null);
    setNmKelas("");
    setKetKelas("");
    setBiayaBaru("0");
    setBiayaNaik("0");
    setKelasModal(true);
  }

  function openEditKelas(row: KelasRow) {
    setEditKelasId(row.idKelas);
    setNmKelas(row.nmKelas ?? "");
    setKetKelas(row.ketKelas ?? "");
    setBiayaBaru(String(row.biayaDaftarBaru ?? 0));
    setBiayaNaik(String(row.biayaDaftarNaikunit ?? 0));
    setKelasModal(true);
  }

  async function saveKelas(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch("/api/master/kelas", {
        method: editKelasId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editKelasId ? { idKelas: editKelasId } : {}),
          nmKelas,
          ketKelas,
          biayaDaftarBaru: Number(biayaBaru || 0),
          biayaDaftarNaikunit: Number(biayaNaik || 0),
        }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        setKelasModal(false);
        await loadMaster();
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setSaving(false);
    }
  }

  async function deleteKelas(id: number, name: string | null) {
    if (saving) return;
    if (!confirm(`Hapus kelas "${name ?? id}"?`)) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/master/kelas?id=${id}`, { method: "DELETE" });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) await loadMaster();
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setSaving(false);
    }
  }

  function openAddTahun() {
    setEditTahunId(null);
    setNmTahunAjaran("");
    setThnajaran("");
    setAktifBaru("T");
    setTahunModal(true);
  }

  function openEditTahun(row: TahunRow) {
    setEditTahunId(row.idTahunAjaran);
    setNmTahunAjaran(row.nmTahunAjaran ?? "");
    setThnajaran(row.thnajaran ?? "");
    setAktifBaru(row.aktif === "Y" ? "Y" : "T");
    setTahunModal(true);
  }

  async function saveTahun(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch("/api/master/tahun-ajaran", {
        method: editTahunId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editTahunId
            ? { idTahunAjaran: editTahunId, action: "update", nmTahunAjaran, thnajaran }
            : { nmTahunAjaran, thnajaran, aktif: aktifBaru }
        ),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        setTahunModal(false);
        await loadMaster();
        router.refresh();
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setSaving(false);
    }
  }

  async function activateTahun(id: number) {
    if (saving) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch("/api/master/tahun-ajaran", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idTahunAjaran: id, action: "activate" }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        await loadMaster();
        router.refresh();
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setSaving(false);
    }
  }

  async function deleteTahun(id: number, name: string | null) {
    if (saving) return;
    if (!confirm(`Hapus tahun ajaran "${name ?? id}"?`)) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/master/tahun-ajaran?id=${id}`, { method: "DELETE" });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        await loadMaster();
        router.refresh();
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setSaving(false);
    }
  }

  function toggleAll() {
    if (selectedIds.length === batchStudents.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(batchStudents.map((s) => s.idSiswa));
    }
  }

  function toggleOne(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function submitBatch(action: "move_class" | "graduate") {
    if (selectedIds.length === 0) {
      setBanner({ type: "err", text: "Pilih minimal satu santri terlebih dahulu." });
      return;
    }
    const label =
      action === "move_class"
        ? `Pindahkan ${selectedIds.length} santri terpilih ke kelas tujuan?`
        : `Luluskan ${selectedIds.length} santri terpilih?`;
    if (!confirm(label)) return;

    setBanner(null);
    const res = await fetch("/api/master/santri/batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        action === "move_class"
          ? { action, studentIds: selectedIds, targetKelasId: Number(targetKelasId) }
          : { action, studentIds: selectedIds }
      ),
    });
    const json = (await res.json()) as { ok: boolean; message?: string };
    setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
    if (json.ok) {
      await Promise.all([loadBatchStudents(sourceKelasId), loadMaster()]);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Kelas &amp; Tahun Ajaran</h1>
          <p className="text-xs text-slate-500">
            Kelola data kelas, tahun ajaran aktif, kenaikan/pindah kelas, dan kelulusan santri.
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

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: "kelas", label: "Data Kelas", icon: Layers },
          { key: "tahun", label: "Tahun Ajaran", icon: Calendar },
          { key: "kenaikan", label: "Kenaikan / Pindah Kelas", icon: ArrowRightLeft },
          { key: "kelulusan", label: "Kelulusan Santri", icon: GraduationCap },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key as TabKey)}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              tab === key
                ? "bg-emerald-700 text-white shadow-xs"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === "kelas" && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">Daftar Kelas</h2>
            <button
              type="button"
              onClick={openAddKelas}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Kelas
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Nama Kelas</th>
                  <th className="px-4 py-3">Keterangan</th>
                  <th className="px-4 py-3">Biaya Daftar Baru</th>
                  <th className="px-4 py-3">Biaya Naik Unit</th>
                  <th className="px-4 py-3">Santri Aktif</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      Memuat data kelas...
                    </td>
                  </tr>
                ) : (
                  kelasList.map((row) => (
                    <tr key={row.idKelas} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-xs text-slate-500">{row.idKelas}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{row.nmKelas}</td>
                      <td className="px-4 py-3 text-slate-600">{row.ketKelas || "-"}</td>
                      <td className="px-4 py-3 text-slate-700">
                        {formatRupiah(row.biayaDaftarBaru)}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {formatRupiah(row.biayaDaftarNaikunit)}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          {row.totalSantriAktif}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditKelas(row)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                            title="Edit"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteKelas(row.idKelas, row.nmKelas)}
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
        </div>
      )}

      {tab === "tahun" && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">Daftar Tahun Ajaran</h2>
            <button
              type="button"
              onClick={openAddTahun}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Tahun Ajaran
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">No</th>
                  <th className="px-4 py-3">Tahun Ajaran</th>
                  <th className="px-4 py-3">Kode / Tahun</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tahunList.map((row, idx) => (
                  <tr key={row.idTahunAjaran} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-xs text-slate-500">{idx + 1}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{row.nmTahunAjaran}</td>
                    <td className="px-4 py-3 text-slate-600">{row.thnajaran || "-"}</td>
                    <td className="px-4 py-3">
                      {row.aktif === "Y" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Aktif
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => activateTahun(row.idTahunAjaran)}
                          className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Nonaktif (Klik untuk Aktifkan)
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditTahun(row)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTahun(row.idTahunAjaran, row.nmTahunAjaran)}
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

      {(tab === "kenaikan" || tab === "kelulusan") && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            {tab === "kenaikan"
              ? "Perhatian: Memindahkan kelas santri tidak memindahkan tagihan yang sudah terlanjur dibuat di kelas sebelumnya."
              : "Perhatian: Proses kelulusan mengubah status santri terpilih menjadi Lulus. Pastikan hanya santri kelas akhir yang dipilih."}
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Kelas Awal
                </label>
                <select
                  value={sourceKelasId}
                  onChange={(e) => setSourceKelasId(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="all">- Semua Kelas -</option>
                  {kelasList.map((k) => (
                    <option key={k.idKelas} value={String(k.idKelas)}>
                      {k.nmKelas}
                    </option>
                  ))}
                </select>
              </div>

              {tab === "kenaikan" && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Pindah / Naik Ke Kelas
                  </label>
                  <select
                    value={targetKelasId}
                    onChange={(e) => setTargetKelasId(e.target.value)}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {kelasList.map((k) => (
                      <option key={k.idKelas} value={String(k.idKelas)}>
                        {k.nmKelas}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => submitBatch(tab === "kenaikan" ? "move_class" : "graduate")}
              disabled={selectedIds.length === 0}
              className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {tab === "kenaikan"
                ? `Proses Pindah Kelas (${selectedIds.length})`
                : `Proses Luluskan (${selectedIds.length})`}
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="w-12 px-4 py-3">
                      <input
                        type="checkbox"
                        checked={
                          batchStudents.length > 0 && selectedIds.length === batchStudents.length
                        }
                        onChange={toggleAll}
                      />
                    </th>
                    <th className="px-4 py-3">NIS</th>
                    <th className="px-4 py-3">Nama Santri</th>
                    <th className="px-4 py-3">Kelas Saat Ini</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingBatch ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                        Memuat daftar santri aktif...
                      </td>
                    </tr>
                  ) : batchStudents.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                        Tidak ada santri aktif pada filter kelas ini.
                      </td>
                    </tr>
                  ) : (
                    batchStudents.map((s) => (
                      <tr key={s.idSiswa} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(s.idSiswa)}
                            onChange={() => toggleOne(s.idSiswa)}
                          />
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs text-slate-600">
                          {s.nisSiswa}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-slate-900">{s.nmSiswa}</td>
                        <td className="px-4 py-2.5 text-slate-600">{s.nmKelas ?? "-"}</td>
                        <td className="px-4 py-2.5 text-xs font-semibold text-emerald-700">
                          {s.statusSiswa}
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

      {kelasModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              {editKelasId ? "Edit Data Kelas" : "Tambah Data Kelas"}
            </h3>
            <form onSubmit={saveKelas} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Nama Kelas</label>
                <input
                  type="text"
                  required
                  maxLength={20}
                  value={nmKelas}
                  onChange={(e) => setNmKelas(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Keterangan</label>
                <input
                  type="text"
                  value={ketKelas}
                  onChange={(e) => setKetKelas(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Biaya Daftar Baru
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={biayaBaru}
                    onChange={(e) => setBiayaBaru(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Biaya Naik Unit
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={biayaNaik}
                    onChange={(e) => setBiayaNaik(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setKelasModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {tahunModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              {editTahunId ? "Edit Tahun Ajaran" : "Tambah Tahun Ajaran"}
            </h3>
            <form onSubmit={saveTahun} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Nama Tahun Ajaran (maks 9 karakter, mis. 2026/2027)
                </label>
                <input
                  type="text"
                  required
                  maxLength={9}
                  value={nmTahunAjaran}
                  onChange={(e) => setNmTahunAjaran(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Kode Tahun (opsional)
                </label>
                <input
                  type="text"
                  maxLength={10}
                  value={thnajaran}
                  onChange={(e) => setThnajaran(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              {!editTahunId && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Langsung Aktifkan?
                  </label>
                  <select
                    value={aktifBaru}
                    onChange={(e) => setAktifBaru(e.target.value as "Y" | "T")}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="T">Tidak</option>
                    <option value="Y">Ya (Aktifkan)</option>
                  </select>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTahunModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
