import { Suspense } from "react";
import { requireSession } from "@/lib/auth";
import { SantriUploadBuktiClient } from "@/components/santri/SantriUploadBuktiClient";

async function PageContent() {
  await requireSession(["santri", "admin"]);
  return <SantriUploadBuktiClient />;
}

export default function SantriUploadBuktiPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Memuat upload bukti...</div>}>
      <PageContent />
    </Suspense>
  );
}
