"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Database,
  FileText,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Coins,
  Receipt,
  Settings,
  Upload,
  User,
  Wallet,
  X,
} from "lucide-react";
import type { SessionPayload } from "@/lib/session-token";
import { NAV_ITEMS, ROLE_LABELS, type NavItem } from "@/lib/roles";

interface AppShellProps {
  user: SessionPayload;
  sekolahName: string;
  tahunAjaran: string | null;
  logoUrl: string;
  avatarUrl: string;
  children: ReactNode;
}

function NavIcon({ name, className }: { name: NavItem["icon"]; className?: string }) {
  switch (name) {
    case "dashboard":
      return <LayoutDashboard className={className} />;
    case "database":
      return <Database className={className} />;
    case "wallet":
      return <Wallet className={className} />;
    case "receipt":
      return <Receipt className={className} />;
    case "book":
      return <BookOpen className={className} />;
    case "coins":
      return <Coins className={className} />;
    case "filetext":
      return <FileText className={className} />;
    case "settings":
      return <Settings className={className} />;
    case "user":
      return <User className={className} />;
    case "upload":
      return <Upload className={className} />;
  }
}

export function AppShell({
  user,
  sekolahName,
  tahunAjaran,
  logoUrl,
  avatarUrl,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [pwdForm, setPwdForm] = useState({ currentPassword: "", newPassword: "" });
  const [pwdFeedback, setPwdFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [pwdSaving, setPwdSaving] = useState(false);

  const allowedItems = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const mobileTabs = allowedItems.filter((item) => item.mobileShortcut).slice(0, 4);
  const avatarUnoptimized = avatarUrl.startsWith("http");

  useEffect(() => {
    if (!drawerOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setDrawerOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  function isActive(href: string): boolean {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPwdSaving(true);
    setPwdFeedback(null);
    try {
      const res = await fetch("/api/auth/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pwdForm),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setPwdFeedback({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        setPwdForm({ currentPassword: "", newPassword: "" });
      }
    } catch {
      setPwdFeedback({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setPwdSaving(false);
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-emerald-950 text-emerald-50">
      <div className="flex items-center gap-3 border-b border-emerald-900/80 px-4 py-4">
        <Image
          src={logoUrl}
          alt={sekolahName}
          width={40}
          height={40}
          sizes="40px"
          className="h-10 w-10 shrink-0 rounded-lg bg-white object-contain p-1"
        />
        <div className="min-w-0">
          <p className="line-clamp-2 text-sm font-bold leading-tight text-white">{sekolahName}</p>
          <p className="mt-0.5 text-[11px] text-emerald-300">
            {tahunAjaran ? `TA ${tahunAjaran}` : "e-Payment Ponpes"}
          </p>
        </div>
      </div>

      <div className="border-b border-emerald-900/80 px-4 py-3.5">
        <div className="flex items-center gap-3">
          <Image
            src={avatarUrl}
            alt={user.namaLengkap}
            width={36}
            height={36}
            sizes="36px"
            unoptimized={avatarUnoptimized}
            className="h-9 w-9 shrink-0 rounded-full border border-emerald-700 object-cover"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{user.namaLengkap}</p>
            <span className="inline-block rounded-md bg-emerald-800/80 px-2 py-0.5 text-[10px] font-medium text-emerald-100">
              {ROLE_LABELS[user.role]}
            </span>
          </div>
        </div>
      </div>

      <nav aria-label="Navigasi utama" className="sidebar-scroll flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {allowedItems.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={() => setDrawerOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                active
                  ? "bg-emerald-700 text-white shadow-sm"
                  : "text-emerald-100/85 hover:bg-emerald-900/70 hover:text-white"
              }`}
            >
              <NavIcon name={item.icon} className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-emerald-900/80 p-3">
        <button
          type="button"
          onClick={() => {
            setDrawerOpen(false);
            setPwdFeedback(null);
            setPwdModalOpen(true);
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-emerald-100/85 transition hover:bg-emerald-900/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <KeyRound className="h-4 w-4 shrink-0" />
          <span>Ganti Password</span>
        </button>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-rose-200 transition hover:bg-rose-950/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:opacity-60"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>{loggingOut ? "Keluar..." : "Keluar"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="print-hidden fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
          className="fixed inset-0 z-50 flex lg:hidden"
        >
          <div
            aria-hidden="true"
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] shadow-xl">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Tutup menu"
              className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-lg text-emerald-200 hover:bg-emerald-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-h-screen flex-col lg:pl-64 print:pl-0">
        {/* Top Bar */}
        <header data-app-header="true" className="print-hidden sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu navigasi"
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 lg:hidden">
              <Image
                src={logoUrl}
                alt={sekolahName}
                width={28}
                height={28}
                sizes="28px"
                className="h-7 w-7 rounded object-contain"
              />
              <span className="max-w-[180px] truncate text-sm font-bold text-slate-900">
                {sekolahName}
              </span>
            </div>
            <div className="hidden items-center gap-2 text-xs text-slate-500 lg:flex">
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">
                {ROLE_LABELS[user.role]}
              </span>
              {tahunAjaran && (
                <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                  Tahun Ajaran {tahunAjaran}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-semibold text-slate-800">{user.namaLengkap}</p>
              <p className="text-[11px] text-slate-600">@{user.username}</p>
            </div>
            <Image
              src={avatarUrl}
              alt={user.namaLengkap}
              width={32}
              height={32}
              sizes="32px"
              unoptimized={avatarUnoptimized}
              className="h-8 w-8 rounded-full border border-slate-200 object-cover"
            />
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 lg:p-6 lg:pb-8 print:p-0">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigasi cepat"
        className="print-hidden fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-xs lg:hidden"
      >
        <div className="grid grid-flow-col auto-cols-fr">
          {mobileTabs.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-13 flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-600 ${
                  active ? "text-emerald-700" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <NavIcon name={item.icon} className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.mobileLabel ?? item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-controls="mobile-nav-drawer"
            className="flex min-h-13 flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium text-slate-600 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-600"
          >
            <Menu className="h-4 w-4 shrink-0" />
            <span>Menu</span>
          </button>
        </div>
      </nav>

      {pwdModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ganti Password Akun"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 print:hidden"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-emerald-700" />
                <h2 className="text-sm font-bold text-slate-900">Ganti Password Akun</h2>
              </div>
              <button
                type="button"
                onClick={() => setPwdModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
              {pwdFeedback && (
                <div
                  className={`rounded-xl border px-3 py-2 text-xs ${
                    pwdFeedback.type === "ok"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-rose-200 bg-rose-50 text-rose-800"
                  }`}
                >
                  {pwdFeedback.text}
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Password Saat Ini
                </label>
                <input
                  type="password"
                  required
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Password Baru (min. 4 karakter)
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  maxLength={50}
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPwdModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={pwdSaving}
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {pwdSaving ? "Menyimpan..." : "Simpan Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
