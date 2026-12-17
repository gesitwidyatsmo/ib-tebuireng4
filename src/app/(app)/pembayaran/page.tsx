import { Suspense } from "react";
import { requireSession } from "@/lib/auth";
import { PembayaranClient } from "@/components/keuangan/PembayaranClient";

async function PageContent() {
  await requireSession(["admin", "pembayaran"]);
  return <PembayaranClient />;
}

export default function PembayaranPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Memuat kasir pembayaran...</div>}>
      <PageContent />
    </Suspense>
  );
}
