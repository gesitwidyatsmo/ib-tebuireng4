"use client";

import { useEffect, useState } from "react";
import { PiggyBank } from "lucide-react";
import { formatRupiah } from "@/lib/format";

interface TxRow {
  idTransaksi: string;
  tanggal: string;
  debit: number;
  kredit: number;
  keterangan: string;
}

export function SantriTabunganClient() {
  const [saldo, setSaldo] = useState(0);
  const [rows, setRows] = useState<TxRow[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/santri/portal?tahun=all")
      .then((r) => r.json())
      .then(
        (json: {
          ok: boolean;
          profil?: { saldo?: number };
          tabungan?: TxRow[];
        }) => {
          if (!active || !json.ok) return;
          setSaldo(Number(json.profil?.saldo ?? 0));
          setRows(json.tabungan ?? []);
        }
      );
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-emerald-700 to-teal-700 p-5 text-white shadow-sm">
        <div>
          <p className="text-xs font-medium text-emerald-100">Saldo Tabungan Santri</p>
          <h1 className="mt-1 text-2xl font-bold">{formatRupiah(saldo)}</h1>
        </div>
        <PiggyBank className="h-10 w-10 text-emerald-100" />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-900">Riwayat Mutasi Tabungan</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Kode</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Setoran (Debit)</th>
                <th className="px-4 py-3">Penarikan (Kredit)</th>
                <th className="px-4 py-3">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    Belum ada transaksi tabungan.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.idTransaksi}>
                    <td className="px-4 py-2.5 font-mono font-semibold">{r.idTransaksi}</td>
                    <td className="px-4 py-2.5 text-slate-600">{r.tanggal}</td>
                    <td className="px-4 py-2.5 font-semibold text-emerald-700">
                      {r.debit > 0 ? formatRupiah(r.debit) : "-"}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-rose-700">
                      {r.kredit > 0 ? formatRupiah(r.kredit) : "-"}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{r.keterangan || "-"}</td>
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
