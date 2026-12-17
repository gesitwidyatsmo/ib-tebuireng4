import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { tagihanBebas, tagihanBulanan } from "@/db/schema";
import { requireApiSession } from "@/lib/api-auth";

const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function detectImageExtension(buf: Buffer): "jpg" | "png" | "webp" | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "jpg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "png";
  }
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

async function safeRemoveOldFile(uploadDir: string, filename: string | null | undefined) {
  const base = path.basename((filename ?? "").trim());
  if (!base || base === "." || base === "..") return;
  const fullPath = path.resolve(uploadDir, base);
  if (!fullPath.startsWith(`${path.resolve(uploadDir)}${path.sep}`)) return;
  await fs.unlink(fullPath).catch(() => undefined);
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["santri", "admin"]);
  if ("error" in auth) return auth.error;

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ ok: false, message: "Form upload tidak valid" }, { status: 400 });
  }

  const tipe = String(formData.get("tipe") ?? "");
  const idTagihan = Number(formData.get("idTagihan"));
  const keterangan = String(formData.get("keterangan") ?? "").trim().slice(0, 500);
  const file1 = formData.get("file1");
  const file2 = formData.get("file2");
  const file3 = formData.get("file3");

  if ((tipe !== "bulanan" && tipe !== "bebas") || !Number.isInteger(idTagihan) || idTagihan <= 0) {
    return NextResponse.json({ ok: false, message: "Target tagihan tidak valid" }, { status: 400 });
  }

  if (!(file1 instanceof File) || file1.size === 0) {
    return NextResponse.json(
      { ok: false, message: "Minimal 1 foto bukti transfer wajib diunggah." },
      { status: 400 }
    );
  }

  const filesToSave: Array<{ slot: 1 | 2 | 3; bytes: Buffer; ext: "jpg" | "png" | "webp" }> = [];
  for (const [idx, f] of [
    [1, file1],
    [2, file2],
    [3, file3],
  ] as const) {
    if (f instanceof File && f.size > 0) {
      if (f.size > MAX_SIZE_BYTES) {
        return NextResponse.json(
          { ok: false, message: `Ukuran file ${idx} melebihi batas 5 MB.` },
          { status: 400 }
        );
      }
      const bytes = Buffer.from(await f.arrayBuffer());
      const ext = detectImageExtension(bytes);
      if (!ext) {
        return NextResponse.json(
          { ok: false, message: "Isi file bukan gambar JPG, PNG, atau WEBP yang valid." },
          { status: 400 }
        );
      }
      filesToSave.push({ slot: idx, bytes, ext });
    }
  }

  // Ownership verification when logged in as santri
  const ownerIdSiswa = auth.session.role === "santri" ? auth.session.idSiswa ?? 0 : null;
  let existingRow:
    | { fotoBukti1: string | null; fotoBukti2: string | null; fotoBukti3: string | null }
    | undefined;

  if (tipe === "bulanan") {
    const [row] = await db
      .select({
        id: tagihanBulanan.idTagihanBulanan,
        fotoBukti1: tagihanBulanan.fotoBukti1,
        fotoBukti2: tagihanBulanan.fotoBukti2,
        fotoBukti3: tagihanBulanan.fotoBukti3,
      })
      .from(tagihanBulanan)
      .where(
        ownerIdSiswa
          ? and(eq(tagihanBulanan.idTagihanBulanan, idTagihan), eq(tagihanBulanan.idSiswa, ownerIdSiswa))
          : eq(tagihanBulanan.idTagihanBulanan, idTagihan)
      )
      .limit(1);
    existingRow = row;
    if (!row) {
      return NextResponse.json({ ok: false, message: "Tagihan bulanan tidak ditemukan." }, { status: 404 });
    }
  } else {
    const [row] = await db
      .select({
        id: tagihanBebas.idTagihanBebas,
        fotoBukti1: tagihanBebas.fotoBukti1,
        fotoBukti2: tagihanBebas.fotoBukti2,
        fotoBukti3: tagihanBebas.fotoBukti3,
      })
      .from(tagihanBebas)
      .where(
        ownerIdSiswa
          ? and(eq(tagihanBebas.idTagihanBebas, idTagihan), eq(tagihanBebas.idSiswa, ownerIdSiswa))
          : eq(tagihanBebas.idTagihanBebas, idTagihan)
      )
      .limit(1);
    existingRow = row;
    if (!row) {
      return NextResponse.json({ ok: false, message: "Tagihan bebas tidak ditemukan." }, { status: 404 });
    }
  }

  const uploadDir = path.resolve(process.cwd(), "public", "uploads", "foto_bukti");
  await fs.mkdir(uploadDir, { recursive: true });

  const savedNames: Partial<Record<1 | 2 | 3, string>> = {};
  for (const item of filesToSave) {
    const fname = `bukti_${tipe}_${idTagihan}_${crypto.randomUUID()}.${item.ext}`;
    const targetPath = path.resolve(uploadDir, fname);
    await fs.writeFile(targetPath, item.bytes);
    savedNames[item.slot] = fname;

    const oldName =
      item.slot === 1
        ? existingRow?.fotoBukti1
        : item.slot === 2
        ? existingRow?.fotoBukti2
        : existingRow?.fotoBukti3;
    if (oldName) await safeRemoveOldFile(uploadDir, oldName);
  }

  if (tipe === "bulanan") {
    await db
      .update(tagihanBulanan)
      .set({
        ...(savedNames[1] ? { fotoBukti1: savedNames[1] } : {}),
        ...(savedNames[2] ? { fotoBukti2: savedNames[2] } : {}),
        ...(savedNames[3] ? { fotoBukti3: savedNames[3] } : {}),
        ...(keterangan ? { keterangan } : {}),
      })
      .where(eq(tagihanBulanan.idTagihanBulanan, idTagihan));
  } else {
    await db
      .update(tagihanBebas)
      .set({
        ...(savedNames[1] ? { fotoBukti1: savedNames[1] } : {}),
        ...(savedNames[2] ? { fotoBukti2: savedNames[2] } : {}),
        ...(savedNames[3] ? { fotoBukti3: savedNames[3] } : {}),
        ...(keterangan ? { keterangan } : {}),
      })
      .where(eq(tagihanBebas.idTagihanBebas, idTagihan));
  }

  return NextResponse.json({
    ok: true,
    message: "Bukti transfer berhasil diunggah dan menunggu verifikasi bendahara.",
  });
}
