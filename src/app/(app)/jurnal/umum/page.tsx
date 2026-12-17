import { Suspense } from "react";
import { requireSession } from "@/lib/auth";
import { JurnalClient } from "@/components/jurnal/JurnalClient";

async function PageContent() {
  await requireSession(["admin"]);
  return (
    <JurnalClient
      type="umum"
      title="Jurnal Umum"
      subtitle="Pencatatan penerimaan dan pengeluaran kas umum pondok pesantren."
    />
  );
}

export default function JurnalUmumPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Memuat jurnal umum...</div>}>
      <PageContent />
    </Suspense>
  );
}
