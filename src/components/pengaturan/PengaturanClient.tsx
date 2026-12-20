"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Building2, Database, Download, Megaphone, Pencil, Plus, Shield, Trash2 } from "lucide-react";

interface IdentitasData {
  npsn: string;
  nmSekolah: string | null;
  alamat: string | null;
  kabupaten: string;
  propinsi: string;
  nipKepsek: string | null;
  nmKepsek: string | null;
  nipKaTu: string | null;
  nmKaTu: string | null;
  nipBendahara: string | null;
  nmBendahara: string | null;
  waApi: string | null;
}

interface UserRow {
  username: string;
  namaLengkap: string;
  email: string;
  noTelp: string;
  level: string;
  blokir: "Y" | "N";
  lastLogin: string | null;
  jabatan: string;
  tgbidang: string;
  msabdi: string;
}

interface InfoRow {
  id: number;
  pesan: string;
  tanggal: string;
  tujuan: string;
  tujuan1: string;
}

export function PengaturanClient() {
  const router = useRouter();
  const [tab, setTab] = useState<"identitas" | "users" | "info" | "backup">("identitas");
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Identitas
  const [identitasForm, setIdentitasForm] = useState<IdentitasData>({
    npsn: "",
    nmSekolah: "",
    alamat: "",
    kabupaten: "",
    propinsi: "",
    nipKepsek: "",
    nmKepsek: "",
    nipKaTu: "",
    nmKaTu: "",
    nipBendahara: "",
    nmBendahara: "",
    waApi: "",
  });

  // Users
  const [usersList, setUsersList] = useState<UserRow[]>([]);
  const [userModal, setUserModal] = useState(false);
  const [editingUsername, setEditingUsername] = useState<string | null>(null);
  const [userForm, setUserForm] = useState({
    username: "",
    password: "",
    namaLengkap: "",
    email: "",
    noTelp: "",
    level: "admin",
    blokir: "N" as "Y" | "N",
    jabatan: "",
    tgbidang: "",
    msabdi: "",
  });

  // Info
  const [infoTarget, setInfoTarget] = useState<"santri" | "guru">("santri");
  const [infoList, setInfoList] = useState<InfoRow[]>([]);
  const [pesanBaru, setPesanBaru] = useState("");
  const [tujuanBaru, setTujuanBaru] = useState("Semua");

  const loadUsers = useCallback(async () => {
    const res = await fetch("/api/pengaturan/users");
    const json = (await res.json()) as { ok: boolean; data?: UserRow[] };
    if (json.ok && json.data) setUsersList(json.data);
  }, []);

  const loadInfo = useCallback(async () => {
    const res = await fetch(`/api/pengaturan/info?target=${infoTarget}`);
    const json = (await res.json()) as { ok: boolean; data?: InfoRow[] };
    if (json.ok && json.data) setInfoList(json.data);
  }, [infoTarget]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/pengaturan/identitas").then((r) => r.json()),
      fetch("/api/pengaturan/users").then((r) => r.json()),
    ]).then(([idJson, uJson]: [{ ok: boolean; data?: IdentitasData }, { ok: boolean; data?: UserRow[] }]) => {
      if (!active) return;
      if (idJson.ok && idJson.data) {
        const d = idJson.data;
        setIdentitasForm({
          ...d,
          nmSekolah: d.nmSekolah ?? "",
          alamat: d.alamat ?? "",
          nipKepsek: d.nipKepsek ?? "",
          nmKepsek: d.nmKepsek ?? "",
          nipKaTu: d.nipKaTu ?? "",
          nmKaTu: d.nmKaTu ?? "",
          nipBendahara: d.nipBendahara ?? "",
          nmBendahara: d.nmBendahara ?? "",
          waApi: d.waApi ?? "",
        });
      }
      if (uJson.ok && uJson.data) {
        setUsersList(uJson.data);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (tab !== "info") return;
    let active = true;
    fetch(`/api/pengaturan/info?target=${infoTarget}`)
      .then((res) => res.json())
      .then((json: { ok: boolean; data?: InfoRow[] }) => {
        if (active && json.ok && json.data) setInfoList(json.data);
      });
    return () => {
      active = false;
    };
  }, [tab, infoTarget]);

  async function saveIdentitas(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch("/api/pengaturan/identitas", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(identitasForm),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        router.refresh();
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setSaving(false);
    }
  }

  function openAddUser() {
    setEditingUsername(null);
    setUserForm({
      username: "",
      password: "",
      namaLengkap: "",
      email: "",
      noTelp: "",
      level: "pembayaran",
      blokir: "N",
      jabatan: "",
      tgbidang: "",
      msabdi: "",
    });
    setUserModal(true);
  }

  function openEditUser(u: UserRow) {
    setEditingUsername(u.username);
    setUserForm({
      username: u.username,
      password: "",
      namaLengkap: u.namaLengkap,
      email: u.email,
      noTelp: u.noTelp,
      level: u.level,
      blokir: u.blokir,
      jabatan: u.jabatan,
      tgbidang: u.tgbidang,
      msabdi: u.msabdi,
    });
    setUserModal(true);
  }

  async function saveUser(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch("/api/pengaturan/users", {
        method: editingUsername ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userForm),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        setUserModal(false);
        await loadUsers();
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setSaving(false);
    }
  }

  async function deleteUser(username: string) {
    if (saving) return;
    if (!confirm(`Hapus pengguna "${username}"?`)) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/pengaturan/users?username=${encodeURIComponent(username)}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) await loadUsers();
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setSaving(false);
    }
  }

  async function submitInfo(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch("/api/pengaturan/info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target: infoTarget, pesan: pesanBaru, tujuan: tujuanBaru }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        setPesanBaru("");
        await loadInfo();
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setSaving(false);
    }
  }

  async function deleteInfo(id: number) {
    if (saving) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/pengaturan/info?target=${infoTarget}&id=${id}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      if (json.ok) await loadInfo();
      else setBanner({ type: "err", text: json.message ?? "Gagal menghapus" });
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Pengaturan Sistem</h1>
        <p className="text-xs text-slate-500">
          Identitas Pondok Pesantren, manajemen akun admin/petugas, dan pengumuman.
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

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: "identitas", label: "Identitas Pondok", icon: Building2 },
          { key: "users", label: "Admin & Petugas", icon: Shield },
          { key: "info", label: "Pengumuman", icon: Megaphone },
          { key: "backup", label: "Backup Database", icon: Database },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key as typeof tab)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === key
                ? "bg-emerald-700 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === "identitas" && (
        <form
          onSubmit={saveIdentitas}
          className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:grid-cols-2"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">NPSN</label>
            <input
              type="text"
              required
              maxLength={8}
              value={identitasForm.npsn}
              onChange={(e) => setIdentitasForm({ ...identitasForm, npsn: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Nama Pondok / Lembaga
            </label>
            <input
              type="text"
              required
              value={identitasForm.nmSekolah ?? ""}
              onChange={(e) => setIdentitasForm({ ...identitasForm, nmSekolah: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">Alamat</label>
            <input
              type="text"
              value={identitasForm.alamat ?? ""}
              onChange={(e) => setIdentitasForm({ ...identitasForm, alamat: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Kabupaten</label>
            <input
              type="text"
              value={identitasForm.kabupaten}
              onChange={(e) => setIdentitasForm({ ...identitasForm, kabupaten: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Provinsi</label>
            <input
              type="text"
              value={identitasForm.propinsi}
              onChange={(e) => setIdentitasForm({ ...identitasForm, propinsi: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Nama Pimpinan / Kepala Pondok
            </label>
            <input
              type="text"
              value={identitasForm.nmKepsek ?? ""}
              onChange={(e) => setIdentitasForm({ ...identitasForm, nmKepsek: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">NIP Pimpinan</label>
            <input
              type="text"
              value={identitasForm.nipKepsek ?? ""}
              onChange={(e) => setIdentitasForm({ ...identitasForm, nipKepsek: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Nama Ka TU</label>
            <input
              type="text"
              value={identitasForm.nmKaTu ?? ""}
              onChange={(e) => setIdentitasForm({ ...identitasForm, nmKaTu: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Nama Bendahara</label>
            <input
              type="text"
              value={identitasForm.nmBendahara ?? ""}
              onChange={(e) => setIdentitasForm({ ...identitasForm, nmBendahara: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : "Simpan Identitas"}
            </button>
          </div>
        </form>
      )}

      {tab === "users" && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">Daftar Akun Admin &amp; Petugas</h2>
            <button
              type="button"
              onClick={openAddUser}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Plus className="h-3.5 w-3.5" /> Tambah Pengguna
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Username</th>
                  <th className="px-4 py-3">Nama Lengkap</th>
                  <th className="px-4 py-3">Role / Level</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersList.map((u) => (
                  <tr key={u.username} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                      {u.username}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{u.namaLengkap}</p>
                      <p className="text-[11px] text-slate-400">{u.noTelp || u.email || "-"}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        {u.level}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.blokir === "N"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {u.blokir === "N" ? "Aktif" : "Diblokir"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditUser(u)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteUser(u.username)}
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

      {tab === "info" && (
        <div className="grid gap-5 lg:grid-cols-5">
          <form
            onSubmit={submitInfo}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2"
          >
            <h2 className="text-sm font-semibold text-slate-900">Buat Pengumuman Baru</h2>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Target</label>
              <select
                value={infoTarget}
                onChange={(e) => setInfoTarget(e.target.value as "santri" | "guru")}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="santri">Santri &amp; Wali Santri</option>
                <option value="guru">Guru</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Tujuan / Unit</label>
              <input
                type="text"
                value={tujuanBaru}
                onChange={(e) => setTujuanBaru(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Isi Pesan</label>
              <textarea
                rows={4}
                required
                value={pesanBaru}
                onChange={(e) => setPesanBaru(e.target.value)}
                placeholder="Tulis pengumuman..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {saving ? "Menerbitkan..." : "Terbitkan Pengumuman"}
            </button>
          </form>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Riwayat Pengumuman ({infoTarget === "santri" ? "Santri" : "Guru"})
            </h2>
            {infoList.length === 0 ? (
              <p className="text-xs text-slate-400">Belum ada pengumuman.</p>
            ) : (
              infoList.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5"
                >
                  <div>
                    <p className="text-sm text-slate-800">{item.pesan}</p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Tujuan: {item.tujuan || "-"} · {item.tanggal}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteInfo(item.id)}
                    className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "backup" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold text-slate-900">Backup Database MySQL (.sql)</h2>
              <p className="mt-1 text-xs text-slate-600">
                Unduh salinan lengkap seluruh tabel dan data operasional dalam format SQL standar
                (kompatibel dengan phpMyAdmin dan MySQL CLI).
              </p>
            </div>
            <a
              href="/api/pengaturan/backup"
              className="inline-flex w-fit items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Download className="h-4 w-4" /> Download Backup (.sql)
            </a>
          </div>
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
            <strong>Catatan Keamanan:</strong> File backup SQL berisi seluruh data santri,
            transaksi keuangan, dan kredensial pengguna. Simpan di lokasi aman dan jangan bagikan
            secara publik.
          </div>
        </div>
      )}

      {userModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              {editingUsername ? `Edit Pengguna: ${editingUsername}` : "Tambah Pengguna Baru"}
            </h3>
            <form onSubmit={saveUser} className="mt-4 space-y-3">
              {!editingUsername && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Username *</label>
                  <input
                    type="text"
                    required
                    value={userForm.username}
                    onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Nama Lengkap *</label>
                <input
                  type="text"
                  required
                  value={userForm.namaLengkap}
                  onChange={(e) => setUserForm({ ...userForm, namaLengkap: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {editingUsername ? "Password Baru (kosongkan jika tetap)" : "Password *"}
                </label>
                <input
                  type="password"
                  required={!editingUsername}
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Role / Level</label>
                  <select
                    value={userForm.level}
                    onChange={(e) => setUserForm({ ...userForm, level: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="admin">admin</option>
                    <option value="masterdata">masterdata</option>
                    <option value="pembayaran">pembayaran</option>
                    <option value="pembangunan">pembangunan</option>
                    <option value="kosmakan">kosmakan</option>
                    <option value="tabungan">tabungan</option>
                  </select>
                </div>
                {editingUsername && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Blokir</label>
                    <select
                      value={userForm.blokir}
                      onChange={(e) =>
                        setUserForm({ ...userForm, blokir: e.target.value as "Y" | "N" })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option value="N">Tidak (Aktif)</option>
                      <option value="Y">Ya (Blokir)</option>
                    </select>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">No Telp</label>
                  <input
                    type="text"
                    value={userForm.noTelp}
                    onChange={(e) => setUserForm({ ...userForm, noTelp: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Jabatan</label>
                  <input
                    type="text"
                    value={userForm.jabatan}
                    onChange={(e) => setUserForm({ ...userForm, jabatan: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUserModal(false)}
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
