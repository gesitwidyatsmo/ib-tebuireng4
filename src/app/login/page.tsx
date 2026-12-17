import { Suspense } from "react";
import { cacheLife } from "next/cache";
import Image from "next/image";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { identitas, tahunAjaran } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { LoginForm } from "@/components/LoginForm";

async function getLoginBranding() {
  "use cache";
  cacheLife("minutes");

  try {
    const [[sekolah], [taAktif]] = await Promise.all([
      db.select().from(identitas).limit(1),
      db.select().from(tahunAjaran).where(eq(tahunAjaran.aktif, "Y")).limit(1),
    ]);

    return {
      namaSekolah: sekolah?.nmSekolah ?? "TEBUIRENG 4 AL-ISHLAH",
      alamat: [sekolah?.alamat, sekolah?.kabupaten, sekolah?.propinsi]
        .filter(Boolean)
        .join(", "),
      tahunAjaranAktif: taAktif?.nmTahunAjaran ?? null,
    };
  } catch {
    return {
      namaSekolah: "TEBUIRENG 4 AL-ISHLAH",
      alamat: "",
      tahunAjaranAktif: null,
    };
  }
}

async function SessionRedirectGuard() {
  const session = await getSession();
  if (session) {
    redirect("/dashboard");
  }
  return null;
}

export default async function LoginPage() {
  const { namaSekolah, alamat, tahunAjaranAktif } = await getLoginBranding();

  return (
    <main className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 px-4 py-8">
      <Suspense fallback={null}>
        <SessionRedirectGuard />
      </Suspense>

      <div className="mx-auto w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="border-b border-emerald-100 bg-gradient-to-r from-emerald-700 to-teal-700 px-6 py-6 text-white">
          <div className="flex items-center gap-3.5">
            <Image
              src="/uploads/gambar/logo/logo.png"
              alt="Logo Ponpes"
              width={48}
              height={48}
              sizes="48px"
              preload
              className="h-12 w-12 rounded-xl bg-white/95 object-contain p-1 shadow-sm"
            />
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-emerald-100">
                Digital e-Payment &amp; Tabungan
              </p>
              <h1 className="text-lg font-bold leading-tight">{namaSekolah}</h1>
              {tahunAjaranAktif && (
                <span className="mt-1 inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-50">
                  Tahun Ajaran {tahunAjaranAktif}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="p-6">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-slate-900">
              Masuk ke Sistem
            </h2>
            <p className="text-xs text-slate-600">
              Gunakan akun Admin/Petugas atau NIS Santri yang aktif.
            </p>
          </div>

          <LoginForm />

          {alamat && (
            <p className="mt-6 border-t border-slate-100 pt-4 text-center text-[11px] text-slate-600">
              {alamat}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
