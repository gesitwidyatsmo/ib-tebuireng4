import { sql } from "drizzle-orm";
import { db } from "@/db";

export async function GET() {
  const isProd = process.env.NODE_ENV === "production";
  try {
    const [siswaRes, identitasRes, tahunRes] = await Promise.all([
      db.execute(sql`SELECT COUNT(*) AS total_siswa FROM siswa`),
      db.execute(sql`SELECT nmSekolah FROM identitas LIMIT 1`),
      db.execute(sql`SELECT nmTahunAjaran FROM tahun_ajaran WHERE aktif = 'Y' LIMIT 1`),
    ]);

    if (isProd) {
      return Response.json({ ok: true });
    }

    const siswaRows = siswaRes[0] as unknown as Array<{ total_siswa: number }>;
    const identitasRows = identitasRes[0] as unknown as Array<{ nmSekolah: string }>;
    const tahunRows = tahunRes[0] as unknown as Array<{ nmTahunAjaran: string }>;

    return Response.json({
      ok: true,
      database: process.env.DB_NAME ?? "u1366060_ib",
      sekolah: identitasRows[0]?.nmSekolah ?? null,
      tahunAjaranAktif: tahunRows[0]?.nmTahunAjaran ?? null,
      totalSiswa: Number(siswaRows[0]?.total_siswa ?? 0),
    });
  } catch (error) {
    return Response.json(
      isProd
        ? { ok: false, error: "Service unavailable" }
        : {
            ok: false,
            error: error instanceof Error ? error.message : "Database connection failed",
          },
      { status: 500 }
    );
  }
}
