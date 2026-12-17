export function formatRupiah(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatTanggalIndo(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function getSalamWaktu(date: Date = new Date()): string {
  const hourStr = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(date);
  const h = Number(hourStr);
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 19) return "Selamat sore";
  return "Selamat malam";
}

export function resolveAvatarPath(
  foto: string | null | undefined,
  jk?: string | null
): string {
  const clean = (foto ?? "").trim();
  if (clean) {
    if (clean.startsWith("http") || clean.startsWith("/")) return clean;
    return `/uploads/foto/${clean}`;
  }
  return jk === "P" ? "/uploads/foto/avatarwomen.jpg" : "/uploads/foto/avatarboy.jpg";
}
