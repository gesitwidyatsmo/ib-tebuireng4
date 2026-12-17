import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireApiSession } from "@/lib/api-auth";

const LEVEL_OPTIONS = [
  "admin",
  "masterdata",
  "pembayaran",
  "pembangunan",
  "kosmakan",
  "tabungan",
] as const;

const createUserSchema = z.object({
  username: z.string().trim().min(3, "Username minimal 3 karakter").max(50),
  password: z.string().min(4, "Password minimal 4 karakter").max(50),
  namaLengkap: z.string().trim().min(1, "Nama lengkap wajib diisi").max(100),
  email: z.string().trim().max(100).optional().default(""),
  noTelp: z.string().trim().max(20).optional().default(""),
  level: z.enum(LEVEL_OPTIONS).default("admin"),
  jabatan: z.string().trim().max(150).optional().default(""),
  tgbidang: z.string().trim().max(150).optional().default(""),
  msabdi: z.string().trim().max(100).optional().default(""),
});

const patchUserSchema = z.object({
  username: z.string().trim().min(1).max(50),
  password: z.string().max(50).optional().default(""),
  namaLengkap: z.string().trim().min(1).max(100),
  email: z.string().trim().max(100).optional().default(""),
  noTelp: z.string().trim().max(20).optional().default(""),
  level: z.enum(LEVEL_OPTIONS),
  blokir: z.enum(["Y", "N"]).default("N"),
  jabatan: z.string().trim().max(150).optional().default(""),
  tgbidang: z.string().trim().max(150).optional().default(""),
  msabdi: z.string().trim().max(100).optional().default(""),
});

function md5Hex(raw: string): string {
  return crypto.createHash("md5").update(raw).digest("hex");
}

export async function GET() {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const rows = await db
    .select({
      username: users.username,
      namaLengkap: users.namaLengkap,
      email: users.email,
      noTelp: users.noTelp,
      level: users.level,
      blokir: users.blokir,
      lastLogin: users.lastLogin,
      jabatan: users.jabatan,
      tgbidang: users.tgbidang,
      msabdi: users.msabdi,
    })
    .from(users)
    .orderBy(asc(users.namaLengkap));

  return NextResponse.json({ ok: true, data: rows });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const [dup] = await db
    .select({ username: users.username })
    .from(users)
    .where(eq(users.username, d.username))
    .limit(1);

  if (dup) {
    return NextResponse.json(
      { ok: false, message: `Username "${d.username}" sudah digunakan.` },
      { status: 409 }
    );
  }

  await db.insert(users).values({
    username: d.username,
    password: md5Hex(d.password),
    namaLengkap: d.namaLengkap,
    email: d.email,
    noTelp: d.noTelp,
    level: d.level,
    blokir: "N",
    idSession: "",
    foto: "",
    jabatan: d.jabatan,
    tgbidang: d.tgbidang,
    msabdi: d.msabdi,
  });

  return NextResponse.json({ ok: true, message: "Pengguna baru berhasil ditambahkan." });
}

export async function PATCH(request: Request) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = patchUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  if (d.username === auth.session.username && d.blokir === "Y") {
    return NextResponse.json(
      { ok: false, message: "Tidak dapat memblokir akun yang sedang login." },
      { status: 400 }
    );
  }

  await db
    .update(users)
    .set({
      namaLengkap: d.namaLengkap,
      email: d.email,
      noTelp: d.noTelp,
      level: d.level,
      blokir: d.blokir,
      jabatan: d.jabatan,
      tgbidang: d.tgbidang,
      msabdi: d.msabdi,
      ...(d.password ? { password: md5Hex(d.password) } : {}),
    })
    .where(eq(users.username, d.username));

  return NextResponse.json({ ok: true, message: "Data pengguna berhasil diperbarui." });
}

export async function DELETE(request: Request) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const username = (searchParams.get("username") ?? "").trim();
  if (!username) {
    return NextResponse.json({ ok: false, message: "Username tidak valid" }, { status: 400 });
  }
  if (username === auth.session.username) {
    return NextResponse.json(
      { ok: false, message: "Tidak dapat menghapus akun sendiri." },
      { status: 400 }
    );
  }

  await db.delete(users).where(eq(users.username, username));
  return NextResponse.json({ ok: true, message: "Pengguna berhasil dihapus." });
}
