import { Suspense } from "react";
import { requireSession } from "@/lib/auth";
import { HutangTokoClient } from "@/components/keuangan/HutangTokoClient";

async function PageContent() {
  await requireSession(["admin"]);
  return <HutangTokoClient />;
}

export default function HutangTokoPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Memuat hutang toko...</div>}>
      <PageContent />
    </Suspense>
  );
}
