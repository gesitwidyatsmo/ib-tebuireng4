import { Suspense } from "react";
import { requireSession } from "@/lib/auth";
import { TabunganClient } from "@/components/tabungan/TabunganClient";

async function PageContent() {
  await requireSession(["admin", "tabungan"]);
  return <TabunganClient />;
}

export default function TabunganTransaksiPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Memuat modul tabungan...</div>}>
      <PageContent />
    </Suspense>
  );
}
