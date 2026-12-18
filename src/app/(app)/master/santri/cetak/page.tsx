import { Suspense } from "react";
import Image from "next/image";
import { and, asc, eq, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { identitas, kelasSiswa, siswa } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { formatTanggalIndo, resolveAvatarPath } from "@/lib/format";
import { PrintButton } from "@/components/laporan/PrintButton";

function pickParam(val: string | string[] | undefined): string | undefined {
  return Array.isArray(val) ? val[0] : val;
}

const VALID_STATUS = ["Aktif", "Non Aktif", "Pindah", "Drop Out", "Lulus"] as const;

async function SantriCetakContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [session, sp] = await Promise.all([
    requireSession(["admin", "masterdata"]),
    searchParams,
  ]);

  const mode = pickParam(sp.mode) === "daftar" ? "daftar" : "kartu";
  const rawKelas = pickParam(sp.idKelas);
  const idKelas = rawKelas && rawKelas !== "all" ? Number(rawKelas) : null;
  const statusParam = pickParam(sp.statusSiswa) ?? "Aktif";

  const conditions: SQL[] = [];
  if (idKelas && Number.isInteger(idKelas) && idKelas > 0) {
    conditions.push(eq(siswa.idKelas, idKelas));
  }
  if (statusParam !== "all" && (VALID_STATUS as readonly string[]).includes(statusParam)) {
    conditions.push(eq(siswa.statusSiswa, statusParam as (typeof VALID_STATUS)[number]));
  }

  const [[idt], rows] = await Promise.all([
    db.select().from(identitas).limit(1),
    db
      .select({
        idSiswa: siswa.idSiswa,
        nisSiswa: siswa.nisSiswa,
        nisnSiswa: siswa.nisnSiswa,
        nmSiswa: siswa.nmSiswa,
        jkSiswa: siswa.jkSiswa,
        nmKelas: kelasSiswa.nmKelas,
        statusSiswa: siswa.statusSiswa,
        nmOrtu: siswa.nmOrtu,
        alamatOrtu: siswa.alamatOrtu,
        noHpOrtu: siswa.noHpOrtu,
        tahunmasuk: siswa.tahunmasuk,
        foto: siswa.foto,
      })
      .from(siswa)
      .leftJoin(kelasSiswa, eq(siswa.idKelas, kelasSiswa.idKelas))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(asc(kelasSiswa.idKelas), asc(siswa.nmSiswa))
      .limit(300),
  ]);

  return (
    <div className="mx-auto max-w-5xl">
      <PrintButton backHref="/master/santri" backLabel="Kembali ke Data Santri" />

      {mode === "kartu" ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 print:hidden">
            Menampilkan <strong>{rows.length}</strong> kartu santri (maks. 300 per cetak). Gunakan
            filter kelas di halaman Data Santri untuk mencetak per kelas.
          </div>

          <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-2">
            {rows.map((s) => (
              <div
                key={s.idSiswa}
                className="break-inside-avoid overflow-hidden rounded-xl border-2 border-emerald-800 bg-white shadow-xs print:shadow-none"
              >
                <div className="flex items-center gap-2.5 bg-emerald-800 px-3.5 py-2 text-white">
                  <Image
                    src="/uploads/gambar/logo/logo.png"
                    alt="Logo"
                    width={32}
                    height={32}
                    unoptimized
                    className="h-8 w-8 shrink-0 rounded bg-white object-contain p-0.5"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-bold uppercase tracking-wide">
                      {idt?.nmSekolah ?? "TEBUIRENG 4 AL-ISHLAH"}
                    </p>
                    <p className="text-[9px] text-emerald-100">KARTU IDENTITAS SANTRI</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3.5 text-xs">
                  <Image
                    src={resolveAvatarPath(s.foto, s.jkSiswa)}
                    alt={s.nmSiswa ?? "Santri"}
                    width={64}
                    height={80}
                    unoptimized
                    className="h-20 w-16 shrink-0 rounded-lg border border-slate-200 object-cover"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="truncate text-sm font-bold text-slate-900">{s.nmSiswa}</p>
                    <p className="text-[11px] text-slate-600">
                      NIS: <strong className="font-mono">{s.nisSiswa}</strong>
                    </p>
                    <p className="text-[11px] text-slate-600">
                      NISN: <span className="font-mono">{s.nisnSiswa || "-"}</span>
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Kelas: <strong>{s.nmKelas ?? "-"}</strong> ·{" "}
                      {s.jkSiswa === "P" ? "Putri" : "Putra"}
                    </p>
                    <p className="truncate text-[10px] text-slate-500">
                      Wali: {s.nmOrtu || "-"} · Masuk {s.tahunmasuk || "-"}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <article className="rounded-xl border border-slate-300 bg-white p-6 text-slate-900 shadow-sm print:border-none print:p-0 print:shadow-none">
          <div className="flex items-center gap-4 border-b-2 border-slate-900 pb-4">
            <Image
              src="/uploads/gambar/logo/logo.png"
              alt={idt?.nmSekolah ?? "Logo"}
              width={56}
              height={56}
              unoptimized
              className="h-14 w-14 shrink-0 object-contain"
            />
            <div className="flex-1 text-center">
              <h1 className="text-lg font-bold uppercase">
                {idt?.nmSekolah ?? "TEBUIRENG 4 AL-ISHLAH"}
              </h1>
              <p className="text-xs text-slate-600">
                {[idt?.alamat, idt?.kabupaten, idt?.propinsi].filter(Boolean).join(", ")}
              </p>
              <p className="mt-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
                DAFTAR DATA SANTRI ({statusParam === "all" ? "Semua Status" : statusParam})
              </p>
            </div>
          </div>

          <table className="mt-4 w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2 py-1.5 text-center">No</th>
                <th className="border border-slate-300 px-2 py-1.5 text-left">NIS</th>
                <th className="border border-slate-300 px-2 py-1.5 text-left">Nama Santri</th>
                <th className="border border-slate-300 px-2 py-1.5 text-center">JK</th>
                <th className="border border-slate-300 px-2 py-1.5 text-left">Kelas</th>
                <th className="border border-slate-300 px-2 py-1.5 text-left">Wali</th>
                <th className="border border-slate-300 px-2 py-1.5 text-left">No HP Wali</th>
                <th className="border border-slate-300 px-2 py-1.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.idSiswa}>
                  <td className="border border-slate-300 px-2 py-1 text-center">{i + 1}</td>
                  <td className="border border-slate-300 px-2 py-1 font-mono">{r.nisSiswa}</td>
                  <td className="border border-slate-300 px-2 py-1 font-semibold">{r.nmSiswa}</td>
                  <td className="border border-slate-300 px-2 py-1 text-center">{r.jkSiswa}</td>
                  <td className="border border-slate-300 px-2 py-1">{r.nmKelas ?? "-"}</td>
                  <td className="border border-slate-300 px-2 py-1">{r.nmOrtu || "-"}</td>
                  <td className="border border-slate-300 px-2 py-1">{r.noHpOrtu || "-"}</td>
                  <td className="border border-slate-300 px-2 py-1 text-center">
                    {r.statusSiswa}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-8 flex justify-end text-center text-xs">
            <div className="w-56">
              <p className="text-slate-600">
                {idt?.kabupaten || "Indramayu"}, {formatTanggalIndo(new Date())}
              </p>
              <p className="font-semibold">Petugas Tata Usaha</p>
              <div className="h-14" />
              <p className="font-bold underline">{idt?.nmKaTu || session.namaLengkap}</p>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}

export default function SantriCetakPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Memuat halaman cetak...</div>}>
      <SantriCetakContent searchParams={searchParams} />
    </Suspense>
  );
}
