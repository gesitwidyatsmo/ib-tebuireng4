import { Suspense } from "react";
import { requireSession } from "@/lib/auth";
import { JurnalClient } from "@/components/jurnal/JurnalClient";

async function PageContent() {
  await requireSession(["admin", "pembangunan"]);
  return (
    <JurnalClient
      type="pmb"
      title="Jurnal Pembangunan (PMB)"
      subtitle="Pencatatan penerimaan dan pengeluaran dana pembangunan."
    />
  );
}

export default function JurnalPmbPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Memuat jurnal pembangunan...</div>}>
      <PageContent />
    </Suspense>
  );
}
