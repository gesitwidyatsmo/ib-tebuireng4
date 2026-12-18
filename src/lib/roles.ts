export const USER_ROLES = [
  "admin",
  "masterdata",
  "pembayaran",
  "pembangunan",
  "kosmakan",
  "tabungan",
  "santri",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Administrator",
  masterdata: "Master Data",
  pembayaran: "Petugas Pembayaran",
  pembangunan: "Keuangan Pembangunan",
  kosmakan: "Keuangan Kos / Makan",
  tabungan: "Petugas Tabungan",
  santri: "Santri / Wali Santri",
};

export interface NavItem {
  label: string;
  mobileLabel?: string;
  href: string;
  icon:
    | "dashboard"
    | "database"
    | "wallet"
    | "receipt"
    | "book"
    | "coins"
    | "filetext"
    | "settings"
    | "user"
    | "upload";
  roles: UserRole[];
  mobileShortcut?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: "dashboard",
    roles: ["admin", "masterdata", "pembayaran", "pembangunan", "kosmakan", "tabungan", "santri"],
    mobileShortcut: true,
  },
  // Master Data
  {
    label: "Data Santri",
    mobileLabel: "Santri",
    href: "/master/santri",
    icon: "database",
    roles: ["admin", "masterdata"],
    mobileShortcut: true,
  },
  {
    label: "Kelas & Tahun Ajaran",
    href: "/master/kelas",
    icon: "database",
    roles: ["admin", "masterdata"],
  },
  {
    label: "Guru & Pengabdian",
    href: "/master/guru",
    icon: "database",
    roles: ["admin", "masterdata"],
  },
  // Keuangan & Pembayaran
  {
    label: "Transaksi Pembayaran",
    mobileLabel: "Bayar",
    href: "/pembayaran",
    icon: "receipt",
    roles: ["admin", "pembayaran"],
    mobileShortcut: true,
  },
  {
    label: "Pos & Tarif Bayar",
    href: "/keuangan/jenis-bayar",
    icon: "wallet",
    roles: ["admin"],
  },
  {
    label: "Hutang Toko",
    href: "/pembayaran/hutang-toko",
    icon: "wallet",
    roles: ["admin"],
  },
  // Jurnal
  {
    label: "Jurnal Umum",
    mobileLabel: "Jurnal",
    href: "/jurnal/umum",
    icon: "book",
    roles: ["admin"],
    mobileShortcut: true,
  },
  {
    label: "Jurnal Pembangunan",
    mobileLabel: "Pembangunan",
    href: "/jurnal/pmb",
    icon: "book",
    roles: ["admin", "pembangunan"],
    mobileShortcut: true,
  },
  {
    label: "Jurnal Kos / Makan",
    mobileLabel: "Kos/Makan",
    href: "/jurnal/kos",
    icon: "book",
    roles: ["admin", "kosmakan"],
    mobileShortcut: true,
  },
  // Tabungan
  {
    label: "Tabungan & Nasabah",
    mobileLabel: "Tabungan",
    href: "/tabungan/transaksi",
    icon: "coins",
    roles: ["admin", "tabungan"],
    mobileShortcut: true,
  },
  // Laporan
  {
    label: "Laporan Keuangan",
    mobileLabel: "Laporan",
    href: "/laporan",
    icon: "filetext",
    roles: ["admin", "pembayaran", "pembangunan", "kosmakan", "tabungan"],
    mobileShortcut: true,
  },
  // Portal Santri (gabungan menu-siswa + apknew)
  {
    label: "Tagihan Saya",
    mobileLabel: "Tagihan",
    href: "/santri/tagihan",
    icon: "receipt",
    roles: ["santri"],
    mobileShortcut: true,
  },
  {
    label: "Upload Bukti",
    mobileLabel: "Bukti",
    href: "/santri/upload-bukti",
    icon: "upload",
    roles: ["santri"],
    mobileShortcut: true,
  },
  {
    label: "Tabungan Saya",
    mobileLabel: "Tabungan",
    href: "/santri/tabungan",
    icon: "coins",
    roles: ["santri"],
    mobileShortcut: true,
  },
  {
    label: "Biodata & Pembina",
    mobileLabel: "Biodata",
    href: "/santri/biodata",
    icon: "user",
    roles: ["santri"],
    mobileShortcut: true,
  },
  // Pengaturan
  {
    label: "Pengaturan Sistem",
    href: "/pengaturan",
    icon: "settings",
    roles: ["admin"],
  },
];

const STAFF_ROLES: readonly UserRole[] = [
  "admin",
  "masterdata",
  "pembayaran",
  "pembangunan",
  "kosmakan",
  "tabungan",
];

export function normalizeUserRole(rawLevel: string | null | undefined): UserRole | null {
  const val = (rawLevel ?? "").trim().toLowerCase();
  if (STAFF_ROLES.includes(val as UserRole)) {
    return val as UserRole;
  }
  if (val === "operator") {
    return "pembayaran";
  }
  return null;
}

const ROUTE_ACL: Array<{ prefix: string; roles: UserRole[] }> = [
  { prefix: "/master", roles: ["admin", "masterdata"] },
  { prefix: "/keuangan", roles: ["admin"] },
  { prefix: "/pembayaran/hutang-toko", roles: ["admin"] },
  { prefix: "/pembayaran", roles: ["admin", "pembayaran"] },
  { prefix: "/jurnal/umum", roles: ["admin"] },
  { prefix: "/jurnal/pmb", roles: ["admin", "pembangunan"] },
  { prefix: "/jurnal/kos", roles: ["admin", "kosmakan"] },
  { prefix: "/jurnal", roles: ["admin", "pembangunan", "kosmakan"] },
  { prefix: "/tabungan", roles: ["admin", "tabungan"] },
  { prefix: "/laporan", roles: ["admin", "pembayaran", "pembangunan", "kosmakan", "tabungan"] },
  { prefix: "/slip", roles: ["admin", "pembayaran", "santri"] },
  { prefix: "/santri", roles: ["santri", "admin"] },
  { prefix: "/pengaturan", roles: ["admin"] },
  { prefix: "/dashboard", roles: [...USER_ROLES] },
];

export function canAccessPath(pathname: string, role: UserRole): boolean {
  const rule = ROUTE_ACL.find((r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`));
  if (!rule) return true;
  return rule.roles.includes(role);
}
