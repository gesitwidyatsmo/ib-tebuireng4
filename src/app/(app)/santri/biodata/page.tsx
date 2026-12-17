import { Suspense } from "react";
import { requireSession } from "@/lib/auth";
import { SantriBiodataClient } from "@/components/santri/SantriBiodataClient";

async function PageContent() {
  await requireSession(["santri", "admin"]);
  return <SantriBiodataClient />;
}

export default function SantriBiodataPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Memuat biodata santri...</div>}>
      <PageContent />
    </Suspense>
  );
}
