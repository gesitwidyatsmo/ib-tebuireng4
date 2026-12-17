import { Suspense } from "react";
import { requireSession } from "@/lib/auth";
import { PengaturanClient } from "@/components/pengaturan/PengaturanClient";

async function PageContent() {
  await requireSession(["admin"]);
  return <PengaturanClient />;
}

export default function PengaturanPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Memuat pengaturan...</div>}>
      <PageContent />
    </Suspense>
  );
}
