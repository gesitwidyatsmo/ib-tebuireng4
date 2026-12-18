import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { requireApiSession } from "@/lib/api-auth";
import { db } from "@/db";

export async function GET(request: Request) {
  const auth = await requireApiSession(["admin", "pembayaran"]);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const idKelasParam = searchParams.get("idKelas");
  const idTahunParam = searchParams.get("idTahunAjaran");
  const exportType = searchParams.get("export");

  const kelasFilter =
    idKelasParam && idKelasParam !== "all" ? Number(idKelasParam) : null;
  const tahunFilter =
    idTahunParam && idTahunParam !== "all" ? Number(idTahunParam) : null;

  const res = await db.execute(sql`
    SELECT s.idSiswa, s.nisSiswa, s.nmSiswa, s.nmOrtu, s.noHpOrtu, k.idKelas, k.nmKelas,
      COALESCE((
        SELECT SUM(tb.jumlahBayar)
        FROM tagihan_bulanan tb
        INNER JOIN jenis_bayar jb ON jb.idJenisBayar = tb.idJenisBayar
        WHERE tb.idSiswa = s.idSiswa AND tb.statusBayar = '0'
        ${tahunFilter ? sql`AND jb.idTahunAjaran = ${tahunFilter}` : sql``}
      ), 0) AS tunggakanBulanan,
      COALESCE((
        SELECT SUM(GREATEST(0, tb2.totalTagihan - COALESCE((
          SELECT SUM(tbb.jumlahBayar) FROM tagihan_bebas_bayar tbb WHERE tbb.idTagihanBebas = tb2.idTagihanBebas
        ), 0)))
        FROM tagihan_bebas tb2
        INNER JOIN jenis_bayar jb2 ON jb2.idJenisBayar = tb2.idJenisBayar
        WHERE tb2.idSiswa = s.idSiswa AND tb2.statusBayar <> '2'
        ${tahunFilter ? sql`AND jb2.idTahunAjaran = ${tahunFilter}` : sql``}
      ), 0) AS tunggakanBebas
    FROM siswa s
    LEFT JOIN kelas_siswa k ON k.idKelas = s.idKelas
    WHERE s.statusSiswa = 'Aktif'
    ${kelasFilter ? sql`AND s.idKelas = ${kelasFilter}` : sql``}
    HAVING (tunggakanBulanan + tunggakanBebas) > 0
    ORDER BY (tunggakanBulanan + tunggakanBebas) DESC, s.nmSiswa ASC
    ${exportType === "xlsx" ? sql`` : sql`LIMIT 1000`}
  `);

  const rows = (res[0] as unknown as Array<Record<string, unknown>>).map((r) => {
    const bul = Number(r.tunggakanBulanan ?? 0);
    const beb = Number(r.tunggakanBebas ?? 0);
    return {
      idSiswa: Number(r.idSiswa),
      nisSiswa: String(r.nisSiswa ?? ""),
      nmSiswa: String(r.nmSiswa ?? ""),
      nmOrtu: String(r.nmOrtu ?? ""),
      noHpOrtu: String(r.noHpOrtu ?? ""),
      idKelas: Number(r.idKelas ?? 0),
      nmKelas: String(r.nmKelas ?? "-"),
      tunggakanBulanan: bul,
      tunggakanBebas: beb,
      totalTunggakan: bul + beb,
    };
  });

  if (exportType === "xlsx") {
    const wb = new ExcelJS.Workbook();
    wb.creator = "IB Tebuireng 4";
    const ws = wb.addWorksheet("Tunggakan Santri");
    ws.addRow(["REKAP TUNGGAKAN SANTRI AKTIF"]).font = { bold: true, size: 13 };
    const hdr = ws.addRow([
      "No",
      "NIS",
      "Nama Santri",
      "Kelas",
      "Wali Santri",
      "No HP Wali",
      "Tunggakan Bulanan",
      "Tunggakan Bebas",
      "Total Tunggakan",
    ]);
    hdr.font = { bold: true };
    hdr.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2F4EA" } };

    rows.forEach((r, idx) => {
      ws.addRow([
        idx + 1,
        r.nisSiswa,
        r.nmSiswa,
        r.nmKelas,
        r.nmOrtu || "-",
        r.noHpOrtu || "-",
        r.tunggakanBulanan,
        r.tunggakanBebas,
        r.totalTunggakan,
      ]);
    });

    const totBul = rows.reduce((s, r) => s + r.tunggakanBulanan, 0);
    const totBeb = rows.reduce((s, r) => s + r.tunggakanBebas, 0);
    ws.addRow(["", "", "", "", "", "TOTAL", totBul, totBeb, totBul + totBeb]).font = { bold: true };

    ws.eachRow((row) => {
      row.eachCell((cell) => {
        if (typeof cell.value === "string" && /^[=+@\t\r]|^-.+/.test(cell.value)) {
          cell.value = `'${cell.value}`;
        }
      });
    });
    ws.columns.forEach((col) => {
      col.width = 18;
    });

    const today = new Date().toISOString().slice(0, 10);
    const buf = await wb.xlsx.writeBuffer();
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="rekap_tunggakan_${today}.xlsx"`,
      },
    });
  }

  return NextResponse.json({ ok: true, data: rows });
}
