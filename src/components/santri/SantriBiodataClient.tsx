"use client";

import { useEffect, useState, type FormEvent } from "react";
import { KeyRound, MessageCircle, Phone, User } from "lucide-react";

interface ProfilData {
  nisSiswa: string | null;
  nisnSiswa: string | null;
  nmSiswa: string | null;
  jkSiswa: string | null;
  agamaSiswa: string | null;
  nmKelas: string | null;
  statusSiswa: string | null;
  nmOrtu: string | null;
  alamatOrtu: string | null;
  noHpOrtu: string | null;
  noHpSiswa: string;
  pekerjaanortu: string;
  tahunmasuk: string;
  namaPembinaKamar: string;
  nohpPembinaKamar: string;
  namaPembinaAsrama: string;
  nohpPembinaAsrama: string;
}

interface InfoRow {
  id: number;
  pesan: string;
  tanggal: string;
}

function toWaLink(rawPhone: string): string | null {
  const digits = rawPhone.replace(/[^0-9]/g, "");
  if (!digits) return null;
  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}?text=Assalamualaikum%20Wr.%20Wb.`;
}

export function SantriBiodataClient() {
  const [profil, setProfil] = useState<ProfilData | null>(null);
  const [infoList, setInfoList] = useState<InfoRow[]>([]);
  const [pwdForm, setPwdForm] = useState({ currentPassword: "", newPassword: "" });
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/santri/portal?tahun=all")
      .then((r) => r.json())
      .then((json: { ok: boolean; profil?: ProfilData; info?: InfoRow[] }) => {
        if (!active || !json.ok) return;
        setProfil(json.profil ?? null);
        setInfoList(json.info ?? []);
      });
    return () => {
      active = false;
    };
  }, []);

  async function updatePassword(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    const res = await fetch("/api/santri/portal", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pwdForm),
    });
    const json = (await res.json()) as { ok: boolean; message?: string };
    setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
    if (json.ok) setPwdForm({ currentPassword: "", newPassword: "" });
  }

  const waKamar = profil ? toWaLink(profil.nohpPembinaKamar) : null;
  const waAsrama = profil ? toWaLink(profil.nohpPembinaAsrama) : null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Biodata Santri &amp; Kontak Pembina</h1>
        <p className="text-xs text-slate-500">
          Profil santri, kontak WhatsApp pembina kamar/asrama, pengumuman, dan keamanan akun.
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

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <User className="h-4 w-4 text-emerald-700" />
            <h2 className="text-sm font-bold text-slate-900">Identitas Santri &amp; Wali</h2>
          </div>
          {profil ? (
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              {[
                ["NIS / NISN", `${profil.nisSiswa ?? "-"} / ${profil.nisnSiswa ?? "-"}`],
                ["Nama Lengkap", profil.nmSiswa ?? "-"],
                ["Kelas", profil.nmKelas ?? "-"],
                ["Status", profil.statusSiswa ?? "-"],
                ["Jenis Kelamin", profil.jkSiswa === "P" ? "Perempuan" : "Laki-laki"],
                ["Tahun Masuk", profil.tahunmasuk || "-"],
                ["Nama Orang Tua / Wali", profil.nmOrtu || "-"],
                ["No HP Wali", profil.noHpOrtu || "-"],
                ["Alamat Wali", profil.alamatOrtu || "-"],
                ["No HP Santri", profil.noHpSiswa || "-"],
              ].map(([label, val]) => (
                <div key={label} className="rounded-xl bg-slate-50 px-3.5 py-2.5">
                  <dt className="text-[11px] font-medium text-slate-500">{label}</dt>
                  <dd className="font-semibold text-slate-900">{val}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-4 text-xs text-slate-400">Memuat biodata...</p>
          )}
        </div>

        <div className="space-y-5">
          {/* Kontak Pembina (fitur apknew) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Phone className="h-4 w-4 text-emerald-700" />
              <h2 className="text-sm font-bold text-slate-900">Kontak Pembina</h2>
            </div>
            <div className="mt-3 space-y-3 text-xs">
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <p className="text-slate-500">Pembina Kamar</p>
                <p className="font-bold text-slate-900">
                  {profil?.namaPembinaKamar || "-"}
                </p>
                <p className="text-slate-600">{profil?.nohpPembinaKamar || "-"}</p>
                {waKamar && (
                  <a
                    href={waKamar}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 font-semibold text-white hover:bg-emerald-800"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Chat WhatsApp
                  </a>
                )}
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <p className="text-slate-500">Pembina Asrama</p>
                <p className="font-bold text-slate-900">
                  {profil?.namaPembinaAsrama || "-"}
                </p>
                <p className="text-slate-600">{profil?.nohpPembinaAsrama || "-"}</p>
                {waAsrama && (
                  <a
                    href={waAsrama}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 font-semibold text-white hover:bg-emerald-800"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Chat WhatsApp
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Ubah Password */}
          <form
            onSubmit={updatePassword}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <KeyRound className="h-4 w-4 text-emerald-700" />
              <h2 className="text-sm font-bold text-slate-900">Ubah Password Akun</h2>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Password Lama
              </label>
              <input
                type="password"
                required
                value={pwdForm.currentPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Password Baru
              </label>
              <input
                type="password"
                required
                minLength={4}
                value={pwdForm.newPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Simpan Password Baru
            </button>
          </form>
        </div>
      </div>

      {infoList.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900">Informasi Pondok</h2>
          <div className="mt-3 space-y-2">
            {infoList.map((item) => (
              <div key={item.id} className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
                <p className="text-slate-800">{item.pesan}</p>
                <p className="mt-1 text-[10px] text-slate-400">{item.tanggal}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
