import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

async function RootRedirect(): Promise<never> {
  const session = await getSession();
  if (session) {
    redirect("/dashboard");
  }
  redirect("/login");
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
          Memuat aplikasi...
        </div>
      }
    >
      <RootRedirect />
    </Suspense>
  );
}
