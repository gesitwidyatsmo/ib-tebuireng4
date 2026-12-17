import { Suspense } from "react";
import { requireSession } from "@/lib/auth";
import { JenisBayarClient } from "@/components/keuangan/JenisBayarClient";

async function PageContent() {
  await requireSession(["admin"]);
  return <JenisBayarClient />;
}

export default function JenisBayarPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Memuat pengaturan tarif...</div>}>
      <PageContent />
    </Suspense>
  );
}
