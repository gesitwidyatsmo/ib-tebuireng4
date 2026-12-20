import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { desc, eq, like, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { kelasSiswa, siswa, transaksi } from "@/db/schema";
import { requireApiSession, TxRuleError } from "@/lib/api-auth";

const createTxSchema = z.object({
  idSiswa: z.coerce.number().int().positive("Santri wajib dipilih"),
  jenis: z.enum(["debit", "kredit"]),
  nominal: z.coerce.number().int().positive("Nominal harus lebih dari 0"),
  tanggal: z.string().trim().min(10).max(10).optional(),
  keterangan: z.string().trim().max(50).optional().default(""),
});

async function recalculateSaldo(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  idSiswaNum: number
) {
  const [sumRow] = await tx
    .select({
      debit: sql<number>`COALESCE(SUM(debit), 0)`,
      kredit: sql<number>`COALESCE(SUM(kredit), 0)`,
    })
    .from(transaksi)
    .where(eq(transaksi.idSiswa, String(idSiswaNum)));

  const saldoBaru = Number(sumRow?.debit ?? 0) - Number(sumRow?.kredit ?? 0);
  await tx.update(siswa).set({ saldo: saldoBaru }).where(eq(siswa.idSiswa, idSiswaNum));
  return saldoBaru;
}

export async function GET(request: Request) {
  const auth = await requireApiSession(["admin", "tabungan"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode");
  const q = (searchParams.get("q") ?? "").trim();
  const exportType = searchParams.get("export");
  const tgl1 = (searchParams.get("tgl1") ?? "").slice(0, 10);
  const tgl2 = (searchParams.get("tgl2") ?? "").slice(0, 10);

  if (mode === "nasabah") {
    const pattern = `%${q}%`;
    const whereClause = q
      ? or(like(siswa.nisSiswa, pattern), like(siswa.nmSiswa, pattern))
      : eq(siswa.statusSiswa, "Aktif");

    const rows = await db
      .select({
        idSiswa: siswa.idSiswa,
        nisSiswa: siswa.nisSiswa,
        nmSiswa: siswa.nmSiswa,
        nmKelas: kelasSiswa.nmKelas,
        saldo: siswa.saldo,
        statusSiswa: siswa.statusSiswa,
      })
      .from(siswa)
      .leftJoin(kelasSiswa, eq(siswa.idKelas, kelasSiswa.idKelas))
      .where(whereClause)
      .orderBy(desc(siswa.saldo))
      .limit(exportType === "xlsx" ? 5000 : 200);

    if (exportType === "xlsx") {
      const wb = new ExcelJS.Workbook();
      wb.creator = "IB Tebuireng 4";
      const ws = wb.addWorksheet("Nasabah Tabungan");
      ws.addRow(["DAFTAR SALDO TABUNGAN SANTRI"]).font = { bold: true, size: 13 };
      const hdr = ws.addRow(["No", "NIS", "Nama Santri", "Kelas", "Status", "Saldo"]);
      hdr.font = { bold: true };
      hdr.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2F4EA" } };
      rows.forEach((r, i) =>
        ws.addRow([i + 1, r.nisSiswa ?? "-", r.nmSiswa ?? "-", r.nmKelas ?? "-", r.statusSiswa ?? "-", Number(r.saldo ?? 0)])
      );
      ws.columns.forEach((c) => {
        c.width = 20;
      });
      const buf = await wb.xlsx.writeBuffer();
      return new NextResponse(new Uint8Array(buf), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="nasabah_tabungan_${new Date().toISOString().slice(0, 10)}.xlsx"`,
        },
      });
    }

    return NextResponse.json({ ok: true, data: rows });
  }

  const idSiswaFilter = searchParams.get("idSiswa");
  const res = await db.execute(sql`
    SELECT t.id_transaksi AS idTransaksi, t.idSiswa, t.tanggal, t.debit, t.kredit, t.keterangan,
           s.nisSiswa, s.nmSiswa, k.nmKelas
    FROM transaksi t
    LEFT JOIN siswa s ON CAST(s.idSiswa AS CHAR) = t.idSiswa
    LEFT JOIN kelas_siswa k ON k.idKelas = s.idKelas
    WHERE 1=1
    ${idSiswaFilter ? sql`AND t.idSiswa = ${idSiswaFilter}` : sql``}
    ${tgl1 ? sql`AND t.tanggal >= ${tgl1}` : sql``}
    ${tgl2 ? sql`AND t.tanggal <= ${tgl2}` : sql``}
    ORDER BY t.tanggal DESC, t.id_transaksi DESC
    ${exportType === "xlsx" ? sql`LIMIT 5000` : sql`LIMIT 500`}
  `);

  if (exportType === "xlsx") {
    const txRows = res[0] as unknown as Array<Record<string, unknown>>;
    const wb = new ExcelJS.Workbook();
    wb.creator = "IB Tebuireng 4";
    const ws = wb.addWorksheet("Transaksi Tabungan");
    ws.addRow(["RIWAYAT TRANSAKSI TABUNGAN SANTRI"]).font = { bold: true, size: 13 };
    const hdr = ws.addRow(["Kode", "Tanggal", "NIS", "Nama Santri", "Kelas", "Debit", "Kredit", "Keterangan"]);
    hdr.font = { bold: true };
    hdr.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2F4EA" } };
    txRows.forEach((r) =>
      ws.addRow([
        String(r.idTransaksi ?? ""),
        String(r.tanggal ?? ""),
        String(r.nisSiswa ?? "-"),
        String(r.nmSiswa ?? "-"),
        String(r.nmKelas ?? "-"),
        Number(r.debit ?? 0),
        Number(r.kredit ?? 0),
        String(r.keterangan ?? "-"),
      ])
    );
    ws.columns.forEach((c) => {
      c.width = 18;
    });
    const buf = await wb.xlsx.writeBuffer();
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="transaksi_tabungan_${new Date().toISOString().slice(0, 10)}.xlsx"`,
      },
    });
  }

  const [sumRow] = await db
    .select({
      debit: sql<number>`COALESCE(SUM(debit), 0)`,
      kredit: sql<number>`COALESCE(SUM(kredit), 0)`,
    })
    .from(transaksi);

  const totalDebit = Number(sumRow?.debit ?? 0);
  const totalKredit = Number(sumRow?.kredit ?? 0);

  return NextResponse.json({
    ok: true,
    data: res[0],
    summary: {
      totalDebit,
      totalKredit,
      totalSaldo: totalDebit - totalKredit,
    },
  });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["admin", "tabungan"]);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = createTxSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const today = (d.tanggal || new Date().toISOString().slice(0, 10)).slice(0, 10);

  try {
    const result = await db.transaction(async (tx) => {
      const lockRes = await tx.execute(
        sql`SELECT idSiswa, saldo FROM siswa WHERE idSiswa = ${d.idSiswa} LIMIT 1 FOR UPDATE`
      );
      const student = (lockRes[0] as unknown as Array<{ idSiswa: number; saldo: number }>)[0];
      if (!student) {
        throw new TxRuleError(404, "Santri tidak ditemukan");
      }

      const [sumRow] = await tx
        .select({
          debit: sql<number>`COALESCE(SUM(debit), 0)`,
          kredit: sql<number>`COALESCE(SUM(kredit), 0)`,
        })
        .from(transaksi)
        .where(eq(transaksi.idSiswa, String(d.idSiswa)));

      const currentSaldo = Number(sumRow?.debit ?? 0) - Number(sumRow?.kredit ?? 0);
      if (d.jenis === "kredit" && d.nominal > currentSaldo) {
        throw new TxRuleError(
          400,
          `Saldo tabungan tidak mencukupi (Saldo saat ini: ${currentSaldo}).`
        );
      }

      const res = await tx.execute(
        sql`SELECT COALESCE(MAX(CAST(SUBSTRING(id_transaksi, 2) AS UNSIGNED)), 0) AS maxNum FROM transaksi WHERE id_transaksi REGEXP '^T[0-9]+$' FOR UPDATE`
      );
      const maxNum = Number(
        ((res[0] as unknown as Array<{ maxNum: number }>)[0]?.maxNum ?? 0)
      );
      const code = `T${String(maxNum + 1).padStart(4, "0")}`;

      await tx.insert(transaksi).values({
        idTransaksi: code,
        idSiswa: String(d.idSiswa),
        tanggal: today,
        debit: d.jenis === "debit" ? d.nominal : 0,
        kredit: d.jenis === "kredit" ? d.nominal : 0,
        keterangan: d.keterangan || (d.jenis === "debit" ? "Setoran" : "Penarikan"),
      });

      const saldoBaru = await recalculateSaldo(tx, d.idSiswa);
      return { code, saldoBaru };
    });

    return NextResponse.json({
      ok: true,
      message: `Transaksi ${result.code} berhasil dicatat.`,
      ...result,
    });
  } catch (err) {
    if (err instanceof TxRuleError) {
      return NextResponse.json({ ok: false, message: err.message }, { status: err.status });
    }
    throw err;
  }
}

export async function DELETE(request: Request) {
  const auth = await requireApiSession(["admin", "tabungan"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const idTransaksi = (searchParams.get("id") ?? "").trim();
  if (!idTransaksi) {
    return NextResponse.json({ ok: false, message: "ID transaksi wajib diisi" }, { status: 400 });
  }

  const [txRow] = await db
    .select()
    .from(transaksi)
    .where(eq(transaksi.idTransaksi, idTransaksi))
    .limit(1);

  if (!txRow) {
    return NextResponse.json({ ok: false, message: "Transaksi tidak ditemukan" }, { status: 404 });
  }

  const idSiswaNum = Number(txRow.idSiswa);
  const saldoBaru = await db.transaction(async (tx) => {
    await tx.delete(transaksi).where(eq(transaksi.idTransaksi, idTransaksi));
    if (Number.isInteger(idSiswaNum) && idSiswaNum > 0) {
      return recalculateSaldo(tx, idSiswaNum);
    }
    return null;
  });

  return NextResponse.json({
    ok: true,
    message: "Transaksi dihapus & saldo disinkronkan.",
    idSiswa: idSiswaNum,
    saldoBaru,
  });
}
