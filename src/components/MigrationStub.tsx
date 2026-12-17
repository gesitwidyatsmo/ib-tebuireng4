import Link from "next/link";
import { ArrowLeft, Construction } from "lucide-react";

interface MigrationStubProps {
  title: string;
  phase: string;
  legacySource: string;
  description: string;
}

export function MigrationStub({
  title,
  phase,
  legacySource,
  description,
}: MigrationStubProps) {
  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex items-start gap-4">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-700">
          <Construction className="h-6 w-6" />
        </div>
        <div className="space-y-2">
          <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
            Jadwal Migrasi: {phase}
          </span>
          <h1 className="text-xl font-bold text-slate-900">{title}</h1>
          <p className="text-sm text-slate-600">{description}</p>
          <p className="text-xs text-slate-400">
            Referensi PHP lama: <code className="rounded bg-slate-100 px-1.5 py-0.5">{legacySource}</code>
          </p>
          <div className="pt-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Kembali ke Dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
