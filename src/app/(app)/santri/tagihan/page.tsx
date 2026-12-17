import { Suspense } from "react";
import { requireSession } from "@/lib/auth";
import { SantriTagihanClient } from "@/components/santri/SantriTagihanClient";

async function PageContent() {
  await requireSession(["santri", "admin"]);
  return <SantriTagihanClient />;
}

export default function SantriTagihanPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Memuat tagihan santri...</div>}>
      <PageContent />
    </Suspense>
  );
}
