import { Suspense } from "react";
import { requireSession } from "@/lib/auth";
import { KelasTahunClient } from "@/components/master/KelasTahunClient";

async function PageContent() {
  await requireSession(["admin", "masterdata"]);
  return <KelasTahunClient />;
}

export default function KelasMasterPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Memuat modul kelas...</div>}>
      <PageContent />
    </Suspense>
  );
}
