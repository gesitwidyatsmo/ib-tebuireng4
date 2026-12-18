"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Download, GraduationCap, Pencil, Plus, Search, Trash2, Upload, Users, X } from "lucide-react";

interface GuruRow {
  nipy: number;
  nama: string;
  jenisKelamin: string;
  nuptk: string;
  tempatLahir: string;
  tglLahir: string;
  alamat: string;
  jabatan: string;
  mataPelajaran: string;
  statusGuru: string;
  status: string;
  tahunMasuk: string;
  nohp: string;
  tmptMengajarSmp: string;
  tmptMengajarSma: string;
  tmptMengajarDiniyah: string;
}

interface PengabdianRow {
  nipy: number;
  nama: string;
  jenisKelamin: string;
  tempatLahir: string;
  tglLahir: string;
  alamat: string;
  jenisPengabdian: string;
  tempatPengabdian: string;
  jabatan: string;
  statusGuru: string;
  status: string;
  tahunMasuk: string;
}

export function GuruClient() {
  const [tab, setTab] = useState<"guru" | "pengabdian">("guru");
  const [q, setQ] = useState("");
  const [guruList, setGuruList] = useState<GuruRow[]>([]);
  const [abdiList, setAbdiList] = useState<PengabdianRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingNipy, setEditingNipy] = useState<number | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [form, setForm] = useState({
    nipy: "",
    nama: "",
    jenisKelamin: "L",
    nuptk: "",
    tempatLahir: "",
    tglLahir: "1990-01-01",
    alamat: "",
    jabatan: "",
    mataPelajaran: "",
    jenisPengabdian: "",
    tempatPengabdian: "",
    statusGuru: "GTY",
    status: "Sudah Menikah",
    tahunMasuk: String(new Date().getFullYear()),
    nohp: "",
  });

  const fetchData = useCallback(async (currentTab: "guru" | "pengabdian", query: string) => {
    const params = new URLSearchParams({ type: currentTab, q: query });
    const res = await fetch(`/api/master/guru?${params.toString()}`);
    return (await res.json()) as {
      ok: boolean;
      data?: GuruRow[] | PengabdianRow[];
    };
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const json = await fetchData(tab, q);
      if (json.ok && json.data) {
        if (tab === "guru") setGuruList(json.data as GuruRow[]);
        else setAbdiList(json.data as PengabdianRow[]);
      }
    } finally {
      setLoading(false);
    }
  }, [fetchData, tab, q]);

  useEffect(() => {
    let active = true;
    fetchData(tab, q)
      .then((json) => {
        if (!active) return;
        if (json.ok && json.data) {
          if (tab === "guru") setGuruList(json.data as GuruRow[]);
          else setAbdiList(json.data as PengabdianRow[]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchData, tab, q]);

  function openAdd() {
    setEditingNipy(null);
    setForm({
      nipy: "",
      nama: "",
      jenisKelamin: "L",
      nuptk: "",
      tempatLahir: "",
      tglLahir: "1990-01-01",
      alamat: "",
      jabatan: "",
      mataPelajaran: "",
      jenisPengabdian: "",
      tempatPengabdian: "",
      statusGuru: tab === "guru" ? "GTY" : "GTTY",
      status: "Sudah Menikah",
      tahunMasuk: String(new Date().getFullYear()),
      nohp: "",
    });
    setModalOpen(true);
  }

  function openEditGuru(row: GuruRow) {
    setEditingNipy(row.nipy);
    setForm({
      nipy: String(row.nipy),
      nama: row.nama,
      jenisKelamin: row.jenisKelamin,
      nuptk: row.nuptk,
      tempatLahir: row.tempatLahir,
      tglLahir: row.tglLahir || "1990-01-01",
      alamat: row.alamat,
      jabatan: row.jabatan,
      mataPelajaran: row.mataPelajaran,
      jenisPengabdian: "",
      tempatPengabdian: "",
      statusGuru: row.statusGuru,
      status: row.status,
      tahunMasuk: row.tahunMasuk,
      nohp: row.nohp,
    });
    setModalOpen(true);
  }

  function openEditAbdi(row: PengabdianRow) {
    setEditingNipy(row.nipy);
    setForm({
      nipy: String(row.nipy),
      nama: row.nama,
      jenisKelamin: row.jenisKelamin,
      nuptk: "",
      tempatLahir: row.tempatLahir,
      tglLahir: row.tglLahir || "1990-01-01",
      alamat: row.alamat,
      jabatan: row.jabatan,
      mataPelajaran: "",
      jenisPengabdian: row.jenisPengabdian,
      tempatPengabdian: row.tempatPengabdian,
      statusGuru: row.statusGuru,
      status: row.status,
      tahunMasuk: row.tahunMasuk,
      nohp: "",
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBanner(null);

    const payload =
      tab === "guru"
        ? {
            type: "guru",
            ...(editingNipy
              ? { nipy: editingNipy }
              : form.nipy
              ? { nipy: Number(form.nipy) }
              : {}),
            nama: form.nama,
            jenisKelamin: form.jenisKelamin,
            nuptk: form.nuptk,
            tempatLahir: form.tempatLahir,
            tglLahir: form.tglLahir,
            alamat: form.alamat,
            jabatan: form.jabatan,
            mataPelajaran: form.mataPelajaran,
            statusGuru: form.statusGuru,
            status: form.status,
            tahunMasuk: form.tahunMasuk,
            nohp: form.nohp,
          }
        : {
            type: "pengabdian",
            ...(editingNipy
              ? { nipy: editingNipy }
              : form.nipy
              ? { nipy: Number(form.nipy) }
              : {}),
            nama: form.nama,
            jenisKelamin: form.jenisKelamin,
            tempatLahir: form.tempatLahir,
            tglLahir: form.tglLahir,
            alamat: form.alamat,
            jenisPengabdian: form.jenisPengabdian,
            tempatPengabdian: form.tempatPengabdian,
            jabatan: form.jabatan,
            statusGuru: form.statusGuru,
            status: form.status,
            tahunMasuk: form.tahunMasuk,
          };

    const res = await fetch("/api/master/guru", {
      method: editingNipy ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { ok: boolean; message?: string };
    setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
    if (json.ok) {
      setModalOpen(false);
      await loadData();
    }
  }

  async function handleDelete(nipy: number, nama: string) {
    if (!confirm(`Hapus data "${nama}"?`)) return;
    setBanner(null);
    const res = await fetch(`/api/master/guru?type=${tab}&nipy=${nipy}`, {
      method: "DELETE",
    });
    const json = (await res.json()) as { ok: boolean; message?: string };
    setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
    if (json.ok) await loadData();
  }

  async function handleImport(e: FormEvent) {
    e.preventDefault();
    if (!importFile) return;
    setImporting(true);
    setBanner(null);
    try {
      const fd = new FormData();
      fd.append("type", tab);
      fd.append("file", importFile);
      const res = await fetch("/api/master/guru/excel", { method: "POST", body: fd });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        setImportOpen(false);
        setImportFile(null);
        await loadData();
      }
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Guru &amp; Pengabdian</h1>
          <p className="text-xs text-slate-500">
            Kelola data tenaga pendidik dan pengabdian Pondok Pesantren.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setImportFile(null);
              setImportOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-3.5 w-3.5 text-emerald-700" /> Import Excel
          </button>
          <a
            href={`/api/master/guru/excel?type=${tab}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-emerald-700" /> Export Excel
          </a>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <Plus className="h-4 w-4" />
            Tambah {tab === "guru" ? "Guru" : "Pengabdian"}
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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("guru")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === "guru"
                ? "bg-emerald-700 text-white"
                : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            <GraduationCap className="h-4 w-4" /> Data Guru
          </button>
          <button
            type="button"
            onClick={() => setTab("pengabdian")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === "pengabdian"
                ? "bg-emerald-700 text-white"
                : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            <Users className="h-4 w-4" /> Data Pengabdian
          </button>
        </div>

        <div className="relative min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama / jabatan..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">NIPY</th>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Jabatan</th>
                <th className="px-4 py-3">
                  {tab === "guru" ? "Mata Pelajaran" : "Tempat Pengabdian"}
                </th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    Memuat data...
                  </td>
                </tr>
              ) : tab === "guru" ? (
                guruList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      Tidak ada data guru.
                    </td>
                  </tr>
                ) : (
                  guruList.map((g) => (
                    <tr key={g.nipy} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">{g.nipy}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{g.nama}</p>
                        <p className="text-[11px] text-slate-400">{g.nohp || "-"}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{g.jabatan || "-"}</td>
                      <td className="px-4 py-3 text-slate-600">{g.mataPelajaran || "-"}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          {g.statusGuru || "-"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditGuru(g)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(g.nipy, g.nama)}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )
              ) : abdiList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    Tidak ada data pengabdian.
                  </td>
                </tr>
              ) : (
                abdiList.map((a) => (
                  <tr key={a.nipy} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{a.nipy}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{a.nama}</td>
                    <td className="px-4 py-3 text-slate-700">{a.jabatan || "-"}</td>
                    <td className="px-4 py-3 text-slate-600">{a.tempatPengabdian || "-"}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        {a.statusGuru || "-"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditAbdi(a)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(a.nipy, a.nama)}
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
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              {editingNipy ? "Edit" : "Tambah"} {tab === "guru" ? "Data Guru" : "Data Pengabdian"}
            </h3>
            <form onSubmit={handleSubmit} className="mt-4 grid gap-3 sm:grid-cols-2">
              {!editingNipy && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    NIPY (kosongkan = otomatis)
                  </label>
                  <input
                    type="number"
                    value={form.nipy}
                    onChange={(e) => setForm({ ...form, nipy: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              )}
              <div className={editingNipy ? "sm:col-span-2" : ""}>
                <label className="mb-1 block text-xs font-medium text-slate-700">Nama *</label>
                <input
                  type="text"
                  required
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Jenis Kelamin</label>
                <select
                  value={form.jenisKelamin}
                  onChange={(e) => setForm({ ...form, jenisKelamin: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="L">Laki-laki</option>
                  <option value="P">Perempuan</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Jabatan</label>
                <input
                  type="text"
                  value={form.jabatan}
                  onChange={(e) => setForm({ ...form, jabatan: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {tab === "guru" ? (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Mata Pelajaran
                    </label>
                    <input
                      type="text"
                      value={form.mataPelajaran}
                      onChange={(e) => setForm({ ...form, mataPelajaran: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">No HP</label>
                    <input
                      type="text"
                      value={form.nohp}
                      onChange={(e) => setForm({ ...form, nohp: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Jenis Pengabdian
                    </label>
                    <input
                      type="text"
                      value={form.jenisPengabdian}
                      onChange={(e) => setForm({ ...form, jenisPengabdian: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Tempat Pengabdian
                    </label>
                    <input
                      type="text"
                      value={form.tempatPengabdian}
                      onChange={(e) => setForm({ ...form, tempatPengabdian: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Status Guru</label>
                <select
                  value={form.statusGuru}
                  onChange={(e) => setForm({ ...form, statusGuru: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="GTY">GTY</option>
                  <option value="GTTY">GTTY</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Tahun Masuk</label>
                <input
                  type="text"
                  maxLength={4}
                  value={form.tahunMasuk}
                  onChange={(e) => setForm({ ...form, tahunMasuk: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">Alamat</label>
                <input
                  type="text"
                  value={form.alamat}
                  onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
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

      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Import {tab === "guru" ? "Data Guru" : "Data Pengabdian"} (Excel)
              </h3>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs text-slate-600">
              <a
                href={`/api/master/guru/excel?type=${tab}&mode=template`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                <Download className="h-3.5 w-3.5" /> Unduh Template (.xlsx)
              </a>
              <form onSubmit={handleImport} className="space-y-3">
                <input
                  type="file"
                  accept=".xlsx"
                  required
                  onChange={(e) => setImportFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setImportOpen(false)}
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
        </div>
      )}
    </div>
  );
}
