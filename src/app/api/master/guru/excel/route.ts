import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { asc, sql } from "drizzle-orm";
import { db } from "@/db";
import { rbGuru, rbPengabdian } from "@/db/schema";
import { requireApiSession } from "@/lib/api-auth";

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
  const type = searchParams.get("type") === "pengabdian" ? "pengabdian" : "guru";
  const mode = searchParams.get("mode");
  const today = new Date().toISOString().slice(0, 10);

  const wb = new ExcelJS.Workbook();
  wb.creator = "IB Tebuireng 4";

  if (type === "pengabdian") {
    const ws = wb.addWorksheet("Data Pengabdian");
    const hdr = ws.addRow([
      "NIPY",
      "Nama*",
      "JK (L/P)",
      "Tempat Lahir",
      "Tgl Lahir (YYYY-MM-DD)",
      "Alamat",
      "Jenis Pengabdian",
      "Tempat Pengabdian",
      "Jabatan",
      "Status Guru",
      "Status Nikah",
      "Tahun Masuk",
    ]);
    hdr.font = { bold: true };
    hdr.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2F4EA" } };

    if (mode === "template") {
      ws.addRow([
        "",
        "Ustadz Fulan",
        "L",
        "Indramayu",
        "1998-05-10",
        "Jl. Pesantren No. 2",
        "Pengajar",
        "Pondok Putri",
        "Pembina Kamar",
        "GTTY",
        "Belum Menikah",
        String(new Date().getFullYear()),
      ]);
    } else {
      const rows = await db.select().from(rbPengabdian).orderBy(asc(rbPengabdian.nama));
      rows.forEach((r) =>
        ws.addRow([
          r.nipy,
          sanitizeFormulaCell(r.nama),
          sanitizeFormulaCell(r.jenisKelamin),
          sanitizeFormulaCell(r.tempatLahir),
          sanitizeFormulaCell(r.tglLahir),
          sanitizeFormulaCell(r.alamat),
          sanitizeFormulaCell(r.jenisPengabdian),
          sanitizeFormulaCell(r.tempatPengabdian),
          sanitizeFormulaCell(r.jabatan),
          sanitizeFormulaCell(r.statusGuru),
          sanitizeFormulaCell(r.status),
          sanitizeFormulaCell(r.tahunMasuk),
        ])
      );
    }

    ws.columns.forEach((c) => {
      c.width = 18;
    });
    const buf = await wb.xlsx.writeBuffer();
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${
          mode === "template" ? "template_pengabdian" : `data_pengabdian_${today}`
        }.xlsx"`,
      },
    });
  }

  const ws = wb.addWorksheet("Data Guru");
  const hdr = ws.addRow([
    "NIPY",
    "Nama*",
    "JK (L/P)",
    "NUPTK",
    "Tempat Lahir",
    "Tgl Lahir (YYYY-MM-DD)",
    "Alamat",
    "Jabatan",
    "Mata Pelajaran",
    "Status Guru",
    "Status Nikah",
    "Tahun Masuk",
    "No HP",
  ]);
  hdr.font = { bold: true };
  hdr.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2F4EA" } };

  if (mode === "template") {
    ws.addRow([
      "",
      "Ustadzah Aisyah",
      "P",
      "1234567890",
      "Indramayu",
      "1992-03-15",
      "Jl. Pondok No. 5",
      "Guru Mapel",
      "Fiqih",
      "GTY",
      "Sudah Menikah",
      "2020",
      "08123456789",
    ]);
  } else {
    const rows = await db.select().from(rbGuru).orderBy(asc(rbGuru.nama));
    rows.forEach((r) =>
      ws.addRow([
        r.nipy,
        sanitizeFormulaCell(r.nama),
        sanitizeFormulaCell(r.jenisKelamin),
        sanitizeFormulaCell(r.nuptk),
        sanitizeFormulaCell(r.tempatLahir),
        sanitizeFormulaCell(r.tglLahir),
        sanitizeFormulaCell(r.alamat),
        sanitizeFormulaCell(r.jabatan),
        sanitizeFormulaCell(r.mataPelajaran),
        sanitizeFormulaCell(r.statusGuru),
        sanitizeFormulaCell(r.status),
        sanitizeFormulaCell(r.tahunMasuk),
        sanitizeFormulaCell(r.nohp),
      ])
    );
  }

  ws.columns.forEach((c) => {
    c.width = 18;
  });
  const buf = await wb.xlsx.writeBuffer();
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${
        mode === "template" ? "template_guru" : `data_guru_${today}`
      }.xlsx"`,
    },
  });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["admin", "masterdata"]);
  if ("error" in auth) return auth.error;

  const formData = await request.formData().catch(() => null);
  const type = formData?.get("type") === "pengabdian" ? "pengabdian" : "guru";
  const file = formData?.get("file");

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { ok: false, message: "Pilih file Excel (.xlsx) terlebih dahulu." },
      { status: 400 }
    );
  }

  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(await file.arrayBuffer());
  } catch {
    return NextResponse.json(
      { ok: false, message: "File Excel (.xlsx) tidak valid." },
      { status: 400 }
    );
  }

  const ws = wb.worksheets[0];
  if (!ws) {
    return NextResponse.json({ ok: false, message: "Worksheet kosong." }, { status: 400 });
  }

  let imported = 0;
  let skipped = 0;

  if (type === "pengabdian") {
    const existing = await db.select({ nipy: rbPengabdian.nipy }).from(rbPengabdian);
    const used = new Set(existing.map((e) => e.nipy));
    const [maxRow] = await db
      .select({ maxId: sql<number>`COALESCE(MAX(nipy), 0)` })
      .from(rbPengabdian);
    let nextId = Number(maxRow?.maxId ?? 0) + 1;

    for (let r = 2; r <= ws.rowCount; r++) {
      const row = ws.getRow(r);
      const nama = cellText(row, 2);
      if (!nama) continue;
      const rawNipy = Number(cellText(row, 1));
      const nipy = Number.isInteger(rawNipy) && rawNipy > 0 ? rawNipy : nextId++;
      if (used.has(nipy)) {
        skipped++;
        continue;
      }

      await db.insert(rbPengabdian).values({
        nipy,
        nama,
        jenisKelamin: cellText(row, 3).toUpperCase() === "P" ? "P" : "L",
        tempatLahir: cellText(row, 4),
        tglLahir: /^\d{4}-\d{2}-\d{2}$/.test(cellText(row, 5))
          ? cellText(row, 5)
          : "1995-01-01",
        alamat: cellText(row, 6),
        kelurahan: "",
        kecamatan: "",
        kabupaten: "",
        provinsi: "",
        jenisPengabdian: cellText(row, 7),
        tempatPengabdian: cellText(row, 8),
        jabatan: cellText(row, 9),
        statusGuru: cellText(row, 10) || "GTTY",
        status: cellText(row, 11) || "Belum Menikah",
        tahunMasuk: (cellText(row, 12) || String(new Date().getFullYear())).slice(0, 4),
      });
      used.add(nipy);
      if (nipy >= nextId) nextId = nipy + 1;
      imported++;
    }

    return NextResponse.json({
      ok: true,
      message: `Import pengabdian selesai: ${imported} ditambahkan, ${skipped} dilewati.`,
    });
  }

  const existing = await db.select({ nipy: rbGuru.nipy }).from(rbGuru);
  const used = new Set(existing.map((e) => e.nipy));
  const [maxRow] = await db.select({ maxId: sql<number>`COALESCE(MAX(nipy), 0)` }).from(rbGuru);
  let nextId = Number(maxRow?.maxId ?? 0) + 1;

  for (let r = 2; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const nama = cellText(row, 2);
    if (!nama) continue;
    const rawNipy = Number(cellText(row, 1));
    const nipy = Number.isInteger(rawNipy) && rawNipy > 0 ? rawNipy : nextId++;
    if (used.has(nipy)) {
      skipped++;
      continue;
    }

    const thnMasuk = (cellText(row, 12) || String(new Date().getFullYear())).slice(0, 4);
    await db.insert(rbGuru).values({
      nipy,
      nama,
      jenisKelamin: cellText(row, 3).toUpperCase() === "P" ? "P" : "L",
      nuptk: cellText(row, 4),
      tempatLahir: cellText(row, 5),
      tglLahir: /^\d{4}-\d{2}-\d{2}$/.test(cellText(row, 6)) ? cellText(row, 6) : "1990-01-01",
      alamat: cellText(row, 7),
      kelurahan: "",
      kecamatan: "",
      kabupaten: "",
      provinsi: "",
      jabatan: cellText(row, 8),
      jabatanLain: "",
      mataPelajaran: cellText(row, 9),
      statusGuru: cellText(row, 10) || "GTY",
      status: cellText(row, 11) || "Sudah Menikah",
      tahunMasuk: thnMasuk,
      tanggalMasuk: `${thnMasuk}-07-01`,
      jarakTempuh: 0,
      tmptMengajarSmp: "",
      tmptMengajarSma: "",
      tmptMengajarDiniyah: "",
      jumlahJam: 0,
      lulus: "",
      tahunLulus: "",
      jurusan: "",
      alamatPendidikan: "",
      kecamatanPend: "",
      kabupatenPend: "",
      provinsiPend: "",
      nilaiAkhir: 0,
      nohp: cellText(row, 13),
    });
    used.add(nipy);
    if (nipy >= nextId) nextId = nipy + 1;
    imported++;
  }

  return NextResponse.json({
    ok: true,
    message: `Import guru selesai: ${imported} ditambahkan, ${skipped} dilewati.`,
  });
}
