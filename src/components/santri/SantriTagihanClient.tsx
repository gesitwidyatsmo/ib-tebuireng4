"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Printer, Upload } from "lucide-react";
import { formatRupiah } from "@/lib/format";

interface BulananRow {
  idTagihanBulanan: number;
  idJenisBayar: number;
  nmJenisBayar: string;
  nmTahunAjaran: string | null;
  nmBulan: string | null;
  jumlahBayar: number;
  tglBayar: string | null;
  statusBayar: "0" | "1";
  caraBayar: string | null;
  fotoBukti1: string | null;
  totalCicilan: number;
}

interface BebasRow {
  idTagihanBebas: number;
  idJenisBayar: number;
  nmJenisBayar: string;
  nmTahunAjaran: string | null;
  totalTagihan: number;
  statusBayar: "0" | "1" | "2";
  fotoBukti1: string | null;
  totalDibayar: number;
}

interface TahunOption {
  idTahunAjaran: number;
  nmTahunAjaran: string | null;
}

export function SantriTagihanClient() {
  const [tahun, setTahun] = useState("all");
  const [tahunList, setTahunList] = useState<TahunOption[]>([]);
  const [bulanan, setBulanan] = useState<BulananRow[]>([]);
  const [bebas, setBebas] = useState<BebasRow[]>([]);

  useEffect(() => {
    let active = true;
    fetch(`/api/santri/portal?tahun=${encodeURIComponent(tahun)}`)
      .then((r) => r.json())
      .then(
        (json: {
          ok: boolean;
          bulanan?: BulananRow[];
          bebas?: BebasRow[];
          tahunList?: TahunOption[];
        }) => {
          if (!active || !json.ok) return;
          setBulanan(json.bulanan ?? []);
          setBebas(json.bebas ?? []);
          if (json.tahunList) setTahunList(json.tahunList);
        }
      );
    return () => {
      active = false;
    };
  }, [tahun]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Tagihan &amp; Histori Pembayaran</h1>
          <p className="text-xs text-slate-500">
            Rincian tagihan bulanan dan bebas per tahun ajaran.
          </p>
        </div>
        <select
          value={tahun}
          onChange={(e) => setTahun(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
        >
          <option value="all">Semua Tahun Ajaran</option>
          {tahunList.map((t) => (
            <option key={t.idTahunAjaran} value={String(t.idTahunAjaran)}>
              TA {t.nmTahunAjaran}
            </option>
          ))}
        </select>
      </div>

      {/* Tagihan Bebas */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900">Tagihan Bebas / Angsuran</h2>
        <div className="mt-3 space-y-2.5">
          {bebas.length === 0 ? (
            <p className="text-xs text-slate-400">Tidak ada tagihan bebas.</p>
          ) : (
            bebas.map((b) => {
              const sisa = Math.max(0, Number(b.totalTagihan) - Number(b.totalDibayar));
              return (
                <div
                  key={b.idTagihanBebas}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{b.nmJenisBayar}</p>
                    <p className="text-xs text-slate-500">
                      TA {b.nmTahunAjaran} · Total {formatRupiah(b.totalTagihan)} · Terbayar{" "}
                      {formatRupiah(b.totalDibayar)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {b.statusBayar === "2" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Lunas
                      </span>
                    ) : (
                      <>
                        <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
                          Sisa {formatRupiah(sisa)}
                        </span>
                        <Link
                          href="/santri/upload-bukti"
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          <Upload className="h-3.5 w-3.5" /> Upload Bukti
                        </Link>
                      </>
                    )}
                    <Link
                      href={`/slip/bebas?id=${b.idTagihanBebas}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Printer className="h-3.5 w-3.5 text-emerald-700" /> Slip
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Tagihan Bulanan */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-900">Tagihan Bulanan</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Jenis / TA</th>
                <th className="px-4 py-3">Bulan</th>
                <th className="px-4 py-3">Tagihan</th>
                <th className="px-4 py-3">Cicilan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Tgl Bayar</th>
                <th className="px-4 py-3 text-right">Slip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bulanan.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    Tidak ada tagihan bulanan.
                  </td>
                </tr>
              ) : (
                bulanan.map((row) => (
                  <tr key={row.idTagihanBulanan} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-slate-900">{row.nmJenisBayar}</p>
                      <p className="text-[11px] text-slate-400">TA {row.nmTahunAjaran}</p>
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-800">{row.nmBulan}</td>
                    <td className="px-4 py-2.5">{formatRupiah(row.jumlahBayar)}</td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {Number(row.totalCicilan) > 0 ? formatRupiah(row.totalCicilan) : "-"}
                    </td>
                    <td className="px-4 py-2.5">
                      {row.statusBayar === "1" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" /> Lunas ({row.caraBayar})
                        </span>
                      ) : row.fotoBukti1 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-700">
                          <Clock className="h-3 w-3" /> Menunggu Verifikasi
                        </span>
                      ) : (
                        <span className="rounded-full bg-rose-50 px-2.5 py-0.5 font-semibold text-rose-700">
                          Belum Bayar
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">
                      {row.statusBayar === "1" && row.tglBayar ? row.tglBayar.slice(0, 10) : "-"}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Link
                        href={`/slip/bulanan?jenis=${row.idJenisBayar}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Printer className="h-3 w-3 text-emerald-700" /> Slip
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
