import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { and, asc, eq, like, or, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { kelasSiswa, siswa } from "@/db/schema";
import { requireApiSession } from "@/lib/api-auth";
import { hashPassword } from "@/lib/auth";

const STATUS_OPTIONS = ["Aktif", "Non Aktif", "Pindah", "Drop Out", "Lulus"] as const;

function sanitizeFormulaCell(val: unknown): string {
  const s = String(val ?? "");
  return /^[=+@\t\r]|^-.+/.test(s) ? `'${s}` : s;
}

function cellText(row: ExcelJS.Row, col: number): string {
  const val = row.getCell(col).value;
  if (val == null) return "";
  if (typeof val === "object" && "text" in val) {
    return String((val as { text?: unknown }).text ?? "").trim();
  }
  return String(val).trim();
}

export async function GET(request: Request) {
  const auth = await requireApiSession(["admin", "masterdata"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode");
  const today = new Date().toISOString().slice(0, 10);

  const wb = new ExcelJS.Workbook();
  wb.creator = "IB Tebuireng 4";

  if (mode === "template") {
    const ws = wb.addWorksheet("Template Santri");
    const hdr = ws.addRow([
      "NIS*",
      "NISN",
      "Nama Santri*",
      "JK (L/P)",
      "Agama",
      "Nama Kelas*",
      "Status",
      "Nama Wali",
      "No HP Wali",
      "No HP Santri",
      "Alamat Wali",
      "Pekerjaan Wali",
      "Tahun Masuk",
      "Keterangan",
    ]);
    hdr.font = { bold: true };
    hdr.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2F4EA" } };

    const kelasList = await db.select().from(kelasSiswa).orderBy(asc(kelasSiswa.idKelas));
    const sampleKelas = kelasList[0]?.nmKelas ?? "VII A";
    ws.addRow([
      "2026001",
      "0012345678",
      "Ahmad Santoso",
      "L",
      "Islam",
      sampleKelas,
      "Aktif",
      "Budi Santoso",
      "081234567890",
      "081234567891",
      "Jl. Pondok No. 1",
      "Wiraswasta",
      String(new Date().getFullYear()),
      "",
    ]);
    ws.columns.forEach((c) => {
      c.width = 18;
    });

    const refSheet = wb.addWorksheet("Daftar Kelas");
    refSheet.addRow(["Nama Kelas Valid"]).font = { bold: true };
    kelasList.forEach((k) => refSheet.addRow([k.nmKelas ?? ""]));
    refSheet.getColumn(1).width = 25;

    const buf = await wb.xlsx.writeBuffer();
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="template_import_santri.xlsx"`,
      },
    });
  }

  const q = (searchParams.get("q") ?? "").trim();
  const idKelasParam = searchParams.get("idKelas");
  const statusParam = searchParams.get("statusSiswa");

  const conditions: SQL[] = [];
  if (q) {
    const pattern = `%${q}%`;
    const cond = or(
      like(siswa.nisSiswa, pattern),
      like(siswa.nisnSiswa, pattern),
      like(siswa.nmSiswa, pattern),
      like(siswa.nmOrtu, pattern)
    );
    if (cond) conditions.push(cond);
  }
  if (idKelasParam && idKelasParam !== "all") {
    const kid = Number(idKelasParam);
    if (Number.isInteger(kid) && kid > 0) conditions.push(eq(siswa.idKelas, kid));
  }
  if (statusParam && statusParam !== "all") {
    if ((STATUS_OPTIONS as readonly string[]).includes(statusParam)) {
      conditions.push(eq(siswa.statusSiswa, statusParam as (typeof STATUS_OPTIONS)[number]));
    }
  }

  const rows = await db
    .select({
      nisSiswa: siswa.nisSiswa,
      nisnSiswa: siswa.nisnSiswa,
      nmSiswa: siswa.nmSiswa,
      jkSiswa: siswa.jkSiswa,
      agamaSiswa: siswa.agamaSiswa,
      nmKelas: kelasSiswa.nmKelas,
      statusSiswa: siswa.statusSiswa,
      nmOrtu: siswa.nmOrtu,
      noHpOrtu: siswa.noHpOrtu,
      noHpSiswa: siswa.noHpSiswa,
      alamatOrtu: siswa.alamatOrtu,
      pekerjaanortu: siswa.pekerjaanortu,
      tahunmasuk: siswa.tahunmasuk,
      keterangan: siswa.keterangan,
      saldo: siswa.saldo,
    })
    .from(siswa)
    .leftJoin(kelasSiswa, eq(siswa.idKelas, kelasSiswa.idKelas))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(kelasSiswa.idKelas), asc(siswa.nmSiswa));

  const ws = wb.addWorksheet("Data Santri");
  ws.addRow(["DATA SANTRI"]).font = { bold: true, size: 13 };
  const hdr = ws.addRow([
    "No",
    "NIS",
    "NISN",
    "Nama Santri",
    "JK",
    "Agama",
    "Kelas",
    "Status",
    "Nama Wali",
    "No HP Wali",
    "No HP Santri",
    "Alamat Wali",
    "Pekerjaan Wali",
    "Tahun Masuk",
    "Keterangan",
    "Saldo Tabungan",
  ]);
  hdr.font = { bold: true };
  hdr.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2F4EA" } };

  rows.forEach((r, idx) => {
    ws.addRow([
      idx + 1,
      sanitizeFormulaCell(r.nisSiswa),
      sanitizeFormulaCell(r.nisnSiswa),
      sanitizeFormulaCell(r.nmSiswa),
      sanitizeFormulaCell(r.jkSiswa),
      sanitizeFormulaCell(r.agamaSiswa),
      sanitizeFormulaCell(r.nmKelas),
      sanitizeFormulaCell(r.statusSiswa),
      sanitizeFormulaCell(r.nmOrtu),
      sanitizeFormulaCell(r.noHpOrtu),
      sanitizeFormulaCell(r.noHpSiswa),
      sanitizeFormulaCell(r.alamatOrtu),
      sanitizeFormulaCell(r.pekerjaanortu),
      sanitizeFormulaCell(r.tahunmasuk),
      sanitizeFormulaCell(r.keterangan),
      Number(r.saldo ?? 0),
    ]);
  });

  ws.columns.forEach((c) => {
    c.width = 18;
  });

  const buf = await wb.xlsx.writeBuffer();
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="data_santri_${today}.xlsx"`,
    },
  });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["admin", "masterdata"]);
  if ("error" in auth) return auth.error;

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { ok: false, message: "Pilih file Excel (.xlsx) terlebih dahulu." },
      { status: 400 }
    );
  }
  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json(
      { ok: false, message: "Ukuran file maksimal 5 MB." },
      { status: 400 }
    );
  }

  const wb = new ExcelJS.Workbook();
  try {
    const ab = await file.arrayBuffer();
    await wb.xlsx.load(ab);
  } catch {
    return NextResponse.json(
      { ok: false, message: "File tidak dapat dibaca sebagai Excel (.xlsx)." },
      { status: 400 }
    );
  }

  const ws = wb.worksheets[0];
  if (!ws) {
    return NextResponse.json({ ok: false, message: "Worksheet kosong." }, { status: 400 });
  }

  const [kelasRows, existingSiswa] = await Promise.all([
    db.select().from(kelasSiswa),
    db.select({ nisSiswa: siswa.nisSiswa }).from(siswa),
  ]);

  const kelasMap = new Map<string, number>();
  kelasRows.forEach((k) => {
    if (k.nmKelas) kelasMap.set(k.nmKelas.trim().toLowerCase(), k.idKelas);
  });
  const existingNis = new Set(
    existingSiswa.map((s) => (s.nisSiswa ?? "").trim()).filter(Boolean)
  );

  let imported = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (let rowIdx = 2; rowIdx <= ws.rowCount; rowIdx++) {
    const row = ws.getRow(rowIdx);
    const nisSiswa = cellText(row, 1);
    const nisnSiswa = cellText(row, 2);
    const nmSiswa = cellText(row, 3);
    if (!nisSiswa && !nmSiswa) continue;

    if (!nisSiswa || !nmSiswa) {
      errors.push(`Baris ${rowIdx}: NIS dan Nama Santri wajib diisi.`);
      skipped++;
      continue;
    }
    if (existingNis.has(nisSiswa)) {
      errors.push(`Baris ${rowIdx}: NIS ${nisSiswa} sudah terdaftar.`);
      skipped++;
      continue;
    }

    const kelasName = cellText(row, 6);
    const idKelas = kelasMap.get(kelasName.toLowerCase()) ?? kelasRows[0]?.idKelas;
    if (!idKelas) {
      errors.push(`Baris ${rowIdx}: Kelas "${kelasName}" tidak ditemukan.`);
      skipped++;
      continue;
    }

    const rawJk = cellText(row, 4).toUpperCase();
    const jkSiswa = rawJk === "P" ? "P" : "L";
    const agamaSiswa = cellText(row, 5) || "Islam";
    const rawStatus = cellText(row, 7);
    const statusSiswa = (STATUS_OPTIONS as readonly string[]).includes(rawStatus)
      ? (rawStatus as (typeof STATUS_OPTIONS)[number])
      : "Aktif";

    const hashed = await hashPassword(nisSiswa);
    await db.insert(siswa).values({
      nisSiswa,
      nisnSiswa,
      nmSiswa,
      jkSiswa,
      agamaSiswa,
      idKelas,
      statusSiswa,
      password: hashed,
      nmOrtu: cellText(row, 8).slice(0, 40),
      noHpOrtu: cellText(row, 9).slice(0, 30),
      noHpSiswa: cellText(row, 10).slice(0, 30),
      alamatOrtu: cellText(row, 11).slice(0, 100),
      pekerjaanortu: cellText(row, 12).slice(0, 200),
      tahunmasuk: (cellText(row, 13) || String(new Date().getFullYear())).slice(0, 4),
      keterangan: cellText(row, 14).slice(0, 25),
      saldo: 0,
      statusGps: "",
      foto: "",
      namaPembinaKamar: "",
      nohpPembinaKamar: "",
      namaPembinaAsrama: "",
      nohpPembinaAsrama: "",
      createdLogin: "2000-01-01 00:00:00",
      createdCookies: "",
    });
    existingNis.add(nisSiswa);
    imported++;
  }

  return NextResponse.json({
    ok: true,
    imported,
    skipped,
    errors: errors.slice(0, 15),
    message: `Import selesai: ${imported} santri ditambahkan, ${skipped} dilewati.`,
  });
}
