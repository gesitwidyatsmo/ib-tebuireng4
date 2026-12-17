"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Database,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  PiggyBank,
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
    case "piggybank":
      return <PiggyBank className={className} />;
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

  const allowedItems = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const mobileTabs = allowedItems.filter((item) => item.mobileShortcut).slice(0, 4);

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

  const sidebarContent = (
    <div className="flex h-full flex-col bg-emerald-950 text-emerald-50">
      <div className="flex items-center gap-3 border-b border-emerald-900/80 px-4 py-4">
        <Image
          src={logoUrl}
          alt={sekolahName}
          width={40}
          height={40}
          unoptimized
          className="h-10 w-10 shrink-0 rounded-lg bg-white object-contain p-1"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-white">{sekolahName}</p>
          <p className="text-[11px] text-emerald-300">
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
            unoptimized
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

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {allowedItems.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setDrawerOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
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

      <div className="border-t border-emerald-900/80 p-3">
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-200 transition hover:bg-rose-950/60 hover:text-white disabled:opacity-60"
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
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] shadow-xl">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Tutup menu"
              className="absolute right-3 top-3 rounded-lg p-1.5 text-emerald-200 hover:bg-emerald-900 hover:text-white"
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
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 lg:hidden">
              <Image
                src={logoUrl}
                alt={sekolahName}
                width={28}
                height={28}
                unoptimized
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
              <p className="text-[11px] text-slate-500">@{user.username}</p>
            </div>
            <Image
              src={avatarUrl}
              alt={user.namaLengkap}
              width={32}
              height={32}
              unoptimized
              className="h-8 w-8 rounded-full border border-slate-200 object-cover"
            />
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 lg:p-6 lg:pb-8 print:p-0">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="print-hidden fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-xs lg:hidden">
        <div className="grid grid-cols-5">
          {mobileTabs.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-medium ${
                  active ? "text-emerald-700" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <NavIcon name={item.icon} className="h-4 w-4" />
                <span className="max-w-[68px] truncate">{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-medium text-slate-500 hover:text-slate-800"
          >
            <Menu className="h-4 w-4" />
            <span>Menu</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
