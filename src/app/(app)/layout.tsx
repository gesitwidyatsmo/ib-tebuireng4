import { Suspense, type ReactNode } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { identitas, tahunAjaran } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { resolveAvatarPath } from "@/lib/format";
import { AppShell } from "@/components/AppShell";

async function AuthenticatedLayout({ children }: { children: ReactNode }) {
  const session = await requireSession();

  const [[sekolah], [taAktif]] = await Promise.all([
    db.select().from(identitas).limit(1),
    db.select().from(tahunAjaran).where(eq(tahunAjaran.aktif, "Y")).limit(1),
  ]);

  const sekolahName = sekolah?.nmSekolah ?? "TEBUIRENG 4 AL-ISHLAH";
  const logoUrl = "/uploads/gambar/logo/logo.png";
  const avatarUrl = resolveAvatarPath(session.foto);

  return (
    <AppShell
      user={session}
      sekolahName={sekolahName}
      tahunAjaran={taAktif?.nmTahunAjaran ?? null}
      logoUrl={logoUrl}
      avatarUrl={avatarUrl}
    >
      {children}
    </AppShell>
  );
}

export default function AppGroupLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
          Memuat ruang kerja...
        </div>
      }
    >
      <AuthenticatedLayout>{children}</AuthenticatedLayout>
    </Suspense>
  );
}
