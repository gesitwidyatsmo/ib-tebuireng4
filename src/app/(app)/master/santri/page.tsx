import { Suspense } from "react";
import { requireSession } from "@/lib/auth";
import { SantriClient } from "@/components/master/SantriClient";

async function PageContent() {
  await requireSession(["admin", "masterdata"]);
  return <SantriClient />;
}

export default function SantriMasterPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Memuat data santri...</div>}>
      <PageContent />
    </Suspense>
  );
}
