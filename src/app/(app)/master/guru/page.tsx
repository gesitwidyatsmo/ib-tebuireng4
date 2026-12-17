import { Suspense } from "react";
import { requireSession } from "@/lib/auth";
import { GuruClient } from "@/components/master/GuruClient";

async function PageContent() {
  await requireSession(["admin", "masterdata"]);
  return <GuruClient />;
}

export default function GuruMasterPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Memuat data guru...</div>}>
      <PageContent />
    </Suspense>
  );
}
