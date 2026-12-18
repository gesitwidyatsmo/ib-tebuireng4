import { Suspense } from "react";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { formatRupiah, formatTanggalIndo } from "@/lib/format";
import { getSlipBebas, getSlipBulanan } from "@/lib/laporan-queries";
import { PrintButton } from "@/components/laporan/PrintButton";

function pickParam(val: string | string[] | undefined): string | undefined {
  return Array.isArray(val) ? val[0] : val;
}

async function SlipContent({
  params,
  searchParams,
}: {
  params: Promise<{ tipe: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ tipe }, sp, session] = await Promise.all([
    params,
    searchParams,
    requireSession(["admin", "pembayaran", "santri"]),
  ]);

  if (tipe !== "bulanan" && tipe !== "bebas") {
    notFound();
  }

  const backHref = session.role === "santri" ? "/santri/tagihan" : "/pembayaran";

  if (tipe === "bulanan") {
    const rawSiswa = pickParam(sp.siswa) ?? pickParam(sp.idSiswa);
    const rawJenis = pickParam(sp.jenis) ?? pickParam(sp.idJenisBayar);
    const rawIdBulanan = pickParam(sp.idBulanan);
    const idSiswa = session.role === "santri" ? session.idSiswa ?? 0 : Number(rawSiswa ?? 0);
    const idJenis = Number(rawJenis ?? 0);
    const filterBulananId = rawIdBulanan ? Number(rawIdBulanan) : null;

    if (
      session.role === "santri" &&
      rawSiswa &&
      Number.isInteger(Number(rawSiswa)) &&
      Number(rawSiswa) !== session.idSiswa
    ) {
      redirect("/dashboard?error=forbidden");
    }

    if (!Number.isInteger(idSiswa) || idSiswa <= 0 || !Number.isInteger(idJenis) || idJenis <= 0) {
      return (
        <div className="mx-auto max-w-3xl">
          <PrintButton backHref={backHref} />
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
            Parameter slip bulanan tidak lengkap (`siswa` & `jenis` diperlukan).
          </div>
        </div>
      );
    }

    const { identitas: idt, student, rows: allRows } = await getSlipBulanan(idSiswa, idJenis);
    if (!student) notFound();

    const rows =
      filterBulananId && Number.isInteger(filterBulananId)
        ? allRows.filter((r) => Number(r.idTagihanBulanan) === filterBulananId)
        : allRows;
    const firstRow = rows[0] ?? allRows[0];
    const isSingle = Boolean(filterBulananId && rows.length === 1);
    const totalTagihan = rows.reduce((s, r) => s + Number(r.jumlahBayar ?? 0), 0);
    const totalTerbayar = rows.reduce(
      (s, r) => (String(r.statusBayar) === "1" ? s + Number(r.jumlahBayar ?? 0) : s),
      0
    );
    const totalSisa = Math.max(0, totalTagihan - totalTerbayar);

    return (
      <div className="mx-auto max-w-3xl">
        <PrintButton backHref={backHref} />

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
              <h1 className="text-lg font-bold uppercase">{idt?.nmSekolah ?? "TEBUIRENG 4 AL-ISHLAH"}</h1>
              <p className="text-xs text-slate-600">
                {[idt?.alamat, idt?.kabupaten, idt?.propinsi].filter(Boolean).join(", ")}
              </p>
              <p className="mt-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
                {isSingle
                  ? "KUITANSI PEMBAYARAN TAGIHAN BULANAN"
                  : "BUKTI PEMBAYARAN TAGIHAN BULANAN"}
              </p>
            </div>
          </div>

          <div className="my-4 grid grid-cols-2 gap-y-1.5 text-xs">
            <div>
              <span className="text-slate-500">Nama Santri: </span>
              <strong>{String(student.nmSiswa ?? "-")}</strong>
            </div>
            <div>
              <span className="text-slate-500">Jenis Tagihan: </span>
              <strong>{String(firstRow?.nmJenisBayar ?? "-")}</strong>
            </div>
            <div>
              <span className="text-slate-500">NIS / Kelas: </span>
              <strong>
                {String(student.nisSiswa ?? "-")} / {String(student.nmKelas ?? "-")}
              </strong>
            </div>
            <div>
              <span className="text-slate-500">Tahun Ajaran: </span>
              <strong>{String(firstRow?.nmTahunAjaran ?? "-")}</strong>
            </div>
          </div>

          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2 py-1.5 text-center">No</th>
                <th className="border border-slate-300 px-2 py-1.5 text-left">Bulan</th>
                <th className="border border-slate-300 px-2 py-1.5 text-right">Nominal</th>
                <th className="border border-slate-300 px-2 py-1.5 text-center">Tanggal Bayar</th>
                <th className="border border-slate-300 px-2 py-1.5 text-center">Cara</th>
                <th className="border border-slate-300 px-2 py-1.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const lunas = String(r.statusBayar) === "1";
                return (
                  <tr key={String(r.idTagihanBulanan)}>
                    <td className="border border-slate-300 px-2 py-1 text-center">{i + 1}</td>
                    <td className="border border-slate-300 px-2 py-1">{String(r.nmBulan ?? "-")}</td>
                    <td className="border border-slate-300 px-2 py-1 text-right">
                      {formatRupiah(Number(r.jumlahBayar ?? 0))}
                    </td>
                    <td className="border border-slate-300 px-2 py-1 text-center">
                      {lunas && r.tglBayar ? String(r.tglBayar) : "-"}
                    </td>
                    <td className="border border-slate-300 px-2 py-1 text-center">
                      {lunas ? String(r.caraBayar || "Tunai") : "-"}
                    </td>
                    <td className="border border-slate-300 px-2 py-1 text-center font-semibold">
                      {lunas ? "LUNAS" : "Belum"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 font-bold">
                <td colSpan={2} className="border border-slate-300 px-2 py-1.5">
                  Total Terbayar / Sisa
                </td>
                <td className="border border-slate-300 px-2 py-1.5 text-right">
                  {formatRupiah(totalTerbayar)}
                </td>
                <td colSpan={3} className="border border-slate-300 px-2 py-1.5 text-right">
                  Sisa Tunggakan: {formatRupiah(totalSisa)}
                </td>
              </tr>
            </tfoot>
          </table>

          <div className="mt-8 flex justify-end text-center text-xs">
            <div className="w-56">
              <p className="text-slate-600">
                {idt?.kabupaten || "Indramayu"}, {formatTanggalIndo(new Date())}
              </p>
              <p className="font-semibold">Bendahara / Petugas</p>
              <div className="h-14" />
              <p className="font-bold underline">{idt?.nmBendahara || session.namaLengkap}</p>
            </div>
          </div>
        </article>
      </div>
    );
  }

  // tipe === "bebas"
  const rawId = pickParam(sp.id) ?? pickParam(sp.idTagihanBebas);
  const rawBayarId = pickParam(sp.bayarId);
  const idTagihanBebas = Number(rawId ?? 0);
  const filterBayarId = rawBayarId ? Number(rawBayarId) : null;
  if (!Number.isInteger(idTagihanBebas) || idTagihanBebas <= 0) {
    return (
      <div className="mx-auto max-w-3xl">
        <PrintButton backHref={backHref} />
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
          Parameter slip bebas tidak valid (`id` tagihan bebas diperlukan).
        </div>
      </div>
    );
  }

  const { identitas: idt, info, history: allHistory } = await getSlipBebas(idTagihanBebas);
  if (!info) notFound();

  if (session.role === "santri" && Number(info.idSiswa) !== session.idSiswa) {
    redirect("/dashboard?error=forbidden");
  }

  const history =
    filterBayarId && Number.isInteger(filterBayarId)
      ? allHistory.filter((h) => Number(h.idTagihanBebasBayar) === filterBayarId)
      : allHistory;
  const isSingleBayar = Boolean(filterBayarId && history.length === 1);
  const totalTagihan = Number(info.totalTagihan ?? 0);
  const totalBayarSemua = allHistory.reduce((s, h) => s + Number(h.jumlahBayar ?? 0), 0);
  const totalBayar = history.reduce((s, h) => s + Number(h.jumlahBayar ?? 0), 0);
  const sisa = Math.max(0, totalTagihan - totalBayarSemua);

  return (
    <div className="mx-auto max-w-3xl">
      <PrintButton backHref={backHref} />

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
            <h1 className="text-lg font-bold uppercase">{idt?.nmSekolah ?? "TEBUIRENG 4 AL-ISHLAH"}</h1>
            <p className="text-xs text-slate-600">
              {[idt?.alamat, idt?.kabupaten, idt?.propinsi].filter(Boolean).join(", ")}
            </p>
            <p className="mt-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
              {isSingleBayar ? "KUITANSI PEMBAYARAN ANGSURAN" : "SLIP ANGSURAN / TAGIHAN BEBAS"}
            </p>
          </div>
        </div>

        <div className="my-4 grid grid-cols-2 gap-y-1.5 text-xs">
          <div>
            <span className="text-slate-500">Nama Santri: </span>
            <strong>{String(info.nmSiswa ?? "-")}</strong>
          </div>
          <div>
            <span className="text-slate-500">Jenis Tagihan: </span>
            <strong>{String(info.nmJenisBayar ?? "-")}</strong>
          </div>
          <div>
            <span className="text-slate-500">NIS / Kelas: </span>
            <strong>
              {String(info.nisSiswa ?? "-")} / {String(info.nmKelas ?? "-")}
            </strong>
          </div>
          <div>
            <span className="text-slate-500">Tahun Ajaran: </span>
            <strong>{String(info.nmTahunAjaran ?? "-")}</strong>
          </div>
          <div>
            <span className="text-slate-500">Total Tagihan: </span>
            <strong>{formatRupiah(totalTagihan)}</strong>
          </div>
          <div>
            <span className="text-slate-500">Status / Sisa: </span>
            <strong>
              {sisa <= 0 ? "LUNAS" : `Belum Lunas (Sisa ${formatRupiah(sisa)})`}
            </strong>
          </div>
        </div>

        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2 py-1.5 text-center">No</th>
              <th className="border border-slate-300 px-2 py-1.5 text-center">Tanggal Bayar</th>
              <th className="border border-slate-300 px-2 py-1.5 text-right">Nominal Angsuran</th>
              <th className="border border-slate-300 px-2 py-1.5 text-center">Cara</th>
              <th className="border border-slate-300 px-2 py-1.5 text-left">Keterangan</th>
            </tr>
          </thead>
          <tbody>
            {history.length === 0 ? (
              <tr>
                <td colSpan={5} className="border border-slate-300 px-3 py-3 text-center text-slate-500">
                  Belum ada riwayat angsuran tercatat.
                </td>
              </tr>
            ) : (
              history.map((h, i) => (
                <tr key={String(h.idTagihanBebasBayar)}>
                  <td className="border border-slate-300 px-2 py-1.5 text-center">{i + 1}</td>
                  <td className="border border-slate-300 px-2 py-1.5 text-center">
                    {String(h.tglBayar ?? "-")}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 text-right">
                    {formatRupiah(Number(h.jumlahBayar ?? 0))}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 text-center">
                    {String(h.caraBayar || "Tunai")}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5">
                    {String(h.ketBayar || "-")}
                  </td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50 font-bold">
              <td colSpan={2} className="border border-slate-300 px-2 py-1.5">
                {isSingleBayar ? "NOMINAL KUITANSI INI" : "TOTAL TERBAYAR"}
              </td>
              <td className="border border-slate-300 px-2 py-1.5 text-right">
                {formatRupiah(totalBayar)}
              </td>
              <td colSpan={2} className="border border-slate-300 px-2 py-1.5 text-right">
                Sisa: {formatRupiah(sisa)}
              </td>
            </tr>
          </tfoot>
        </table>

        <div className="mt-8 flex justify-end text-center text-xs">
          <div className="w-56">
            <p className="text-slate-600">
              {idt?.kabupaten || "Indramayu"}, {formatTanggalIndo(new Date())}
            </p>
            <p className="font-semibold">Bendahara / Petugas</p>
            <div className="h-14" />
            <p className="font-bold underline">{idt?.nmBendahara || session.namaLengkap}</p>
          </div>
        </div>
      </article>
    </div>
  );
}

export default function SlipPage({
  params,
  searchParams,
}: {
  params: Promise<{ tipe: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Memuat slip pembayaran...</div>}>
      <SlipContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
