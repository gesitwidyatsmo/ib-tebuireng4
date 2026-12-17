import { Suspense } from "react";
import { requireSession } from "@/lib/auth";
import { LaporanClient } from "@/components/laporan/LaporanClient";

async function PageContent() {
  const session = await requireSession(["admin", "pembangunan", "kosmakan", "tabungan"]);
  return <LaporanClient role={session.role} />;
}

export default function LaporanPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Memuat modul laporan...</div>}>
      <PageContent />
    </Suspense>
  );
}
