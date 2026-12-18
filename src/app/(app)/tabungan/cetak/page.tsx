import { Suspense } from "react";
import Image from "next/image";
import { eq, sql } from "drizzle-orm";
import { requireSession } from "@/lib/auth";
import { formatRupiah, formatTanggalIndo } from "@/lib/format";
import { db } from "@/db";
import { identitas, kelasSiswa, siswa } from "@/db/schema";
import { PrintButton } from "@/components/laporan/PrintButton";

function pickParam(val: string | string[] | undefined): string | undefined {
  return Array.isArray(val) ? val[0] : val;
}

function computeLedgerRows(rawRows: Array<Record<string, unknown>>) {
  let runningSaldo = 0;
  return rawRows.map((r) => {
    const debit = Number(r.debit ?? 0);
    const kredit = Number(r.kredit ?? 0);
    runningSaldo += debit - kredit;
    return {
      idTransaksi: String(r.idTransaksi ?? ""),
      tanggal: String(r.tanggal ?? ""),
      nisSiswa: String(r.nisSiswa ?? "-"),
      nmSiswa: String(r.nmSiswa ?? "-"),
      nmKelas: String(r.nmKelas ?? "-"),
      debit,
      kredit,
      keterangan: String(r.keterangan ?? "-"),
      saldoBerjalan: runningSaldo,
    };
  });
}

async function TabunganCetakContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [session, sp] = await Promise.all([
    requireSession(["admin", "tabungan"]),
    searchParams,
  ]);

  const rawIdSiswa = pickParam(sp.idSiswa);
  const idSiswa = rawIdSiswa && Number.isInteger(Number(rawIdSiswa)) ? Number(rawIdSiswa) : null;
  const tgl1 = (pickParam(sp.tgl1) ?? "").slice(0, 10);
  const tgl2 = (pickParam(sp.tgl2) ?? "").slice(0, 10);

  const [[idt], studentArr, txRes] = await Promise.all([
    db.select().from(identitas).limit(1),
    idSiswa
      ? db
          .select({
            idSiswa: siswa.idSiswa,
            nisSiswa: siswa.nisSiswa,
            nmSiswa: siswa.nmSiswa,
            nmKelas: kelasSiswa.nmKelas,
            saldo: siswa.saldo,
          })
          .from(siswa)
          .leftJoin(kelasSiswa, eq(siswa.idKelas, kelasSiswa.idKelas))
          .where(eq(siswa.idSiswa, idSiswa))
          .limit(1)
      : Promise.resolve([]),
    db.execute(sql`
      SELECT t.id_transaksi AS idTransaksi, t.tanggal, t.debit, t.kredit, t.keterangan,
             s.nisSiswa, s.nmSiswa, k.nmKelas
      FROM transaksi t
      LEFT JOIN siswa s ON CAST(s.idSiswa AS CHAR) = t.idSiswa
      LEFT JOIN kelas_siswa k ON k.idKelas = s.idKelas
      WHERE 1=1
      ${idSiswa ? sql`AND t.idSiswa = ${String(idSiswa)}` : sql``}
      ${tgl1 ? sql`AND t.tanggal >= ${tgl1}` : sql``}
      ${tgl2 ? sql`AND t.tanggal <= ${tgl2}` : sql``}
      ORDER BY t.tanggal ASC, t.id_transaksi ASC
      LIMIT 1000
    `),
  ]);

  const student = studentArr[0] ?? null;
  const rows = computeLedgerRows(txRes[0] as unknown as Array<Record<string, unknown>>);

  const totalDebit = rows.reduce((s, r) => s + r.debit, 0);
  const totalKredit = rows.reduce((s, r) => s + r.kredit, 0);

  return (
    <div className="mx-auto max-w-4xl">
      <PrintButton backHref="/tabungan/transaksi" backLabel="Kembali ke Tabungan" />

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
              {student ? "BUKU MUTASI TABUNGAN SANTRI" : "LAPORAN MUTASI TABUNGAN SANTRI"}
            </p>
          </div>
        </div>

        {student && (
          <div className="my-4 grid grid-cols-2 gap-y-1 text-xs">
            <div>
              <span className="text-slate-500">Nama Santri: </span>
              <strong>{student.nmSiswa}</strong>
            </div>
            <div>
              <span className="text-slate-500">NIS / Kelas: </span>
              <strong>
                {student.nisSiswa} / {student.nmKelas ?? "-"}
              </strong>
            </div>
            <div>
              <span className="text-slate-500">Saldo Saat Ini: </span>
              <strong>{formatRupiah(student.saldo)}</strong>
            </div>
            <div>
              <span className="text-slate-500">Periode: </span>
              <strong>{tgl1 || tgl2 ? `${tgl1 || "..."} s/d ${tgl2 || "..."}` : "Semua"}</strong>
            </div>
          </div>
        )}

        <table className="mt-3 w-full border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2 py-1.5 text-center">No</th>
              <th className="border border-slate-300 px-2 py-1.5 text-center">Tanggal</th>
              <th className="border border-slate-300 px-2 py-1.5 text-left">Kode</th>
              {!student && <th className="border border-slate-300 px-2 py-1.5 text-left">Santri</th>}
              <th className="border border-slate-300 px-2 py-1.5 text-left">Keterangan</th>
              <th className="border border-slate-300 px-2 py-1.5 text-right">Setor (Debit)</th>
              <th className="border border-slate-300 px-2 py-1.5 text-right">Tarik (Kredit)</th>
              {student && <th className="border border-slate-300 px-2 py-1.5 text-right">Saldo</th>}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={student ? 7 : 7}
                  className="border border-slate-300 px-3 py-4 text-center text-slate-500"
                >
                  Belum ada mutasi transaksi tabungan.
                </td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={r.idTransaksi}>
                  <td className="border border-slate-300 px-2 py-1 text-center">{i + 1}</td>
                  <td className="border border-slate-300 px-2 py-1 text-center">{r.tanggal}</td>
                  <td className="border border-slate-300 px-2 py-1 font-mono">{r.idTransaksi}</td>
                  {!student && (
                    <td className="border border-slate-300 px-2 py-1">
                      {r.nmSiswa} ({r.nisSiswa})
                    </td>
                  )}
                  <td className="border border-slate-300 px-2 py-1">{r.keterangan}</td>
                  <td className="border border-slate-300 px-2 py-1 text-right">
                    {r.debit > 0 ? formatRupiah(r.debit) : "-"}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-right">
                    {r.kredit > 0 ? formatRupiah(r.kredit) : "-"}
                  </td>
                  {student && (
                    <td className="border border-slate-300 px-2 py-1 text-right font-semibold">
                      {formatRupiah(r.saldoBerjalan)}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50 font-bold">
              <td colSpan={student ? 4 : 5} className="border border-slate-300 px-2 py-1.5">
                TOTAL MUTASI
              </td>
              <td className="border border-slate-300 px-2 py-1.5 text-right">
                {formatRupiah(totalDebit)}
              </td>
              <td className="border border-slate-300 px-2 py-1.5 text-right">
                {formatRupiah(totalKredit)}
              </td>
              {student && (
                <td className="border border-slate-300 px-2 py-1.5 text-right">
                  {formatRupiah(totalDebit - totalKredit)}
                </td>
              )}
            </tr>
          </tfoot>
        </table>

        <div className="mt-8 flex justify-end text-center text-xs">
          <div className="w-56">
            <p className="text-slate-600">
              {idt?.kabupaten || "Indramayu"}, {formatTanggalIndo(new Date())}
            </p>
            <p className="font-semibold">Petugas Tabungan</p>
            <div className="h-14" />
            <p className="font-bold underline">{session.namaLengkap}</p>
          </div>
        </div>
      </article>
    </div>
  );
}

export default function TabunganCetakPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Memuat buku tabungan...</div>}>
      <TabunganCetakContent searchParams={searchParams} />
    </Suspense>
  );
}
