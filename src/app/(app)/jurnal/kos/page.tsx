import { Suspense } from "react";
import { requireSession } from "@/lib/auth";
import { JurnalClient } from "@/components/jurnal/JurnalClient";

async function PageContent() {
  await requireSession(["admin", "kosmakan"]);
  return (
    <JurnalClient
      type="kos"
      title="Jurnal Kos / Makan"
      subtitle="Pencatatan penerimaan dan pengeluaran dana konsumsi / kos makan santri."
    />
  );
}

export default function JurnalKosPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Memuat jurnal kos makan...</div>}>
      <PageContent />
    </Suspense>
  );
}
