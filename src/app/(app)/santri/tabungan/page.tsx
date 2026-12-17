import { Suspense } from "react";
import { requireSession } from "@/lib/auth";
import { SantriTabunganClient } from "@/components/santri/SantriTabunganClient";

async function PageContent() {
  await requireSession(["santri", "admin"]);
  return <SantriTabunganClient />;
}

export default function SantriTabunganPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Memuat tabungan santri...</div>}>
      <PageContent />
    </Suspense>
  );
}
