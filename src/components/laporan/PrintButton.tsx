"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";

interface PrintButtonProps {
  backHref: string;
  backLabel?: string;
}

export function PrintButton({ backHref, backLabel = "Kembali" }: PrintButtonProps) {
  return (
    <div className="print-hidden mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <Link
        href={backHref}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
      >
        <ArrowLeft className="h-4 w-4" />
        {backLabel}
      </Link>
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
      >
        <Printer className="h-4 w-4" />
        Cetak / Simpan PDF
      </button>
    </div>
  );
}
