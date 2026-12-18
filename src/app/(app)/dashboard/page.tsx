import { Suspense } from "react";
import Link from "next/link";
import { sql } from "drizzle-orm";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Building2,
  GraduationCap,
  Coins,
  Receipt,
  Scale,
  Upload,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { db } from "@/db";
import { requireSession, type SessionPayload } from "@/lib/auth";
import { formatRupiah, formatTanggalIndo, getSalamWaktu } from "@/lib/format";
import { ROLE_LABELS } from "@/lib/roles";

interface DashboardPageProps {
  searchParams: Promise<{ error?: string }>;
}

function StatCard({
  title,
  value,
  subtitle,
  tone = "slate",
  isNegative = false,
  icon,
}: {
  title: string;
  value: string;
  subtitle?: string;
  tone?: "emerald" | "blue" | "amber" | "rose" | "purple" | "slate";
  isNegative?: boolean;
  icon: React.ReactNode;
}) {
  const toneStyles: Record<string, string> = {
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
    blue: "bg-sky-50 text-sky-700 border-sky-200",
    amber: "bg-amber-50 text-amber-700 border-amber-200",
    rose: "bg-rose-50 text-rose-700 border-rose-200",
    purple: "bg-violet-50 text-violet-700 border-violet-200",
    slate: "bg-slate-100 text-slate-700 border-slate-200",
  };

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-slate-600">{title}</p>
          <p
            className={`mt-1 break-words text-base font-bold leading-snug tabular-nums sm:text-[17px] ${
              isNegative ? "text-rose-700" : "text-slate-900"
            }`}
          >
            {value}
          </p>
          {subtitle && <p className="mt-1 text-[11px] leading-snug text-slate-600">{subtitle}</p>}
        </div>
        <div className={`shrink-0 rounded-xl border p-2 ${toneStyles[tone]}`}>{icon}</div>
      </div>
    </div>
  );
}

async function queryScalar(statement: ReturnType<typeof sql>): Promise<Record<string, unknown>> {
  const res = await db.execute(statement);
  const rows = res[0] as unknown as Array<Record<string, unknown>>;
  return rows[0] ?? {};
}

async function AdminDashboard() {
  const [
    identitasRow,
    userCountRow,
    siswaCountRow,
    bulananRow,
    bulananCicilRow,
    bebasBayarRow,
    jurnalUmumRow,
    jurnalPmbRow,
    jurnalKosRow,
    tabunganRow,
    hutangRow,
  ] = await Promise.all([
    queryScalar(sql`SELECT nmSekolah, nmKepsek FROM identitas LIMIT 1`),
    queryScalar(sql`SELECT COUNT(*) AS total FROM users WHERE blokir = 'N'`),
    queryScalar(sql`SELECT COUNT(*) AS total FROM siswa WHERE statusSiswa = 'Aktif'`),
    queryScalar(
      sql`SELECT COALESCE(SUM(jumlahBayar), 0) AS total FROM tagihan_bulanan WHERE statusBayar = '1'`
    ),
    queryScalar(
      sql`SELECT COALESCE(SUM(tbb.jumlahBayar), 0) AS total FROM tagihan_bulanan tb INNER JOIN tagihan_bulanan_bayar tbb ON tb.idTagihanBulanan = tbb.idTagihanBulanan WHERE tb.statusBayar = '0'`
    ),
    queryScalar(sql`SELECT COALESCE(SUM(jumlahBayar), 0) AS total FROM tagihan_bebas_bayar`),
    queryScalar(
      sql`SELECT COALESCE(SUM(penerimaan), 0) AS masuk, COALESCE(SUM(pengeluaran), 0) AS keluar FROM jurnal_umum`
    ),
    queryScalar(
      sql`SELECT COALESCE(SUM(penerimaan), 0) AS masuk, COALESCE(SUM(pengeluaran), 0) AS keluar FROM jurnal_pembangunan`
    ),
    queryScalar(
      sql`SELECT COALESCE(SUM(penerimaan), 0) AS masuk, COALESCE(SUM(pengeluaran), 0) AS keluar FROM jurnal_kos`
    ),
    queryScalar(
      sql`SELECT COALESCE(SUM(debit), 0) AS debit, COALESCE(SUM(kredit), 0) AS kredit FROM transaksi`
    ),
    queryScalar(sql`SELECT COALESCE(SUM(sisa), 0) AS sisa FROM hutangtoko`),
  ]);

  const bulananLunas = Number(bulananRow.total ?? 0);
  const bulananCicil = Number(bulananCicilRow.total ?? 0);
  const bebasBayar = Number(bebasBayarRow.total ?? 0);

  const juMasuk = Number(jurnalUmumRow.masuk ?? 0);
  const juKeluar = Number(jurnalUmumRow.keluar ?? 0);
  const pmbMasuk = Number(jurnalPmbRow.masuk ?? 0);
  const pmbKeluar = Number(jurnalPmbRow.keluar ?? 0);
  const kosMasuk = Number(jurnalKosRow.masuk ?? 0);
  const kosKeluar = Number(jurnalKosRow.keluar ?? 0);

  const pemasukanBulanan = bulananLunas + bulananCicil + juMasuk;
  const saldoBulanan = pemasukanBulanan - juKeluar;

  const pemasukanBebas = bebasBayar + pmbMasuk;
  const saldoBebas = pemasukanBebas - pmbKeluar;

  const totalPemasukan = pemasukanBulanan + pemasukanBebas + kosMasuk;
  const totalPengeluaran = juKeluar + pmbKeluar + kosKeluar;
  const totalSaldo = totalPemasukan - totalPengeluaran;

  const saldoTabungan = Number(tabunganRow.debit ?? 0) - Number(tabunganRow.kredit ?? 0);
  const sisaHutangToko = Number(hutangRow.sisa ?? 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Pondok Pesantren"
          value={String(identitasRow.nmSekolah ?? "TEBUIRENG 4")}
          subtitle={`Pimpinan: ${String(identitasRow.nmKepsek ?? "-")}`}
          tone="blue"
          icon={<Building2 className="h-5 w-5" />}
        />
        <StatCard
          title="Pengguna Aktif"
          value={String(userCountRow.total ?? 0)}
          subtitle="Admin & Petugas"
          tone="emerald"
          icon={<UserCheck className="h-5 w-5" />}
        />
        <StatCard
          title="Santri Aktif"
          value={Number(siswaCountRow.total ?? 0).toLocaleString("id-ID")}
          subtitle="Status Aktif"
          tone="amber"
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          title="Hutang Toko"
          value={formatRupiah(sisaHutangToko)}
          subtitle="Sisa kewajiban toko"
          tone="purple"
          icon={<Scale className="h-5 w-5" />}
        />
      </div>

      <section aria-label="Akses Cepat Admin" className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-600">
          Akses Cepat
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Link
            href="/pembayaran"
            className="flex min-h-20 flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center text-xs font-semibold text-slate-700 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Receipt className="h-5 w-5 text-emerald-700" />
            Transaksi Pembayaran
          </Link>
          <Link
            href="/master/santri"
            className="flex min-h-20 flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center text-xs font-semibold text-slate-700 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Users className="h-5 w-5 text-emerald-700" />
            Data Santri
          </Link>
          <Link
            href="/tabungan/transaksi"
            className="flex min-h-20 flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center text-xs font-semibold text-slate-700 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Coins className="h-5 w-5 text-emerald-700" />
            Tabungan Santri
          </Link>
          <Link
            href="/laporan"
            className="flex min-h-20 flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center text-xs font-semibold text-slate-700 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Banknote className="h-5 w-5 text-emerald-700" />
            Laporan Keuangan
          </Link>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-600">
          Pembayaran Bulanan &amp; Jurnal Umum
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            title="Pemasukan Bulanan"
            value={formatRupiah(pemasukanBulanan)}
            subtitle="Tagihan lunas, cicilan, jurnal umum"
            tone="emerald"
            icon={<ArrowDownLeft className="h-5 w-5" />}
          />
          <StatCard
            title="Pengeluaran Jurnal Umum"
            value={formatRupiah(juKeluar)}
            tone="rose"
            icon={<ArrowUpRight className="h-5 w-5" />}
          />
          <StatCard
            title="Saldo Bulanan"
            value={formatRupiah(saldoBulanan)}
            isNegative={saldoBulanan < 0}
            tone="emerald"
            icon={<Wallet className="h-5 w-5" />}
          />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-600">
          Pembayaran Bebas &amp; Pembangunan
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            title="Pemasukan Bebas &amp; PMB"
            value={formatRupiah(pemasukanBebas)}
            tone="blue"
            icon={<ArrowDownLeft className="h-5 w-5" />}
          />
          <StatCard
            title="Pengeluaran Pembangunan"
            value={formatRupiah(pmbKeluar)}
            tone="rose"
            icon={<ArrowUpRight className="h-5 w-5" />}
          />
          <StatCard
            title="Saldo Bebas &amp; PMB"
            value={formatRupiah(saldoBebas)}
            isNegative={saldoBebas < 0}
            tone="blue"
            icon={<Wallet className="h-5 w-5" />}
          />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-600">
          Rekap Keseluruhan &amp; Tabungan
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Pemasukan"
            value={formatRupiah(totalPemasukan)}
            subtitle="Termasuk Jurnal Kos/Makan"
            tone="emerald"
            icon={<Banknote className="h-5 w-5" />}
          />
          <StatCard
            title="Total Pengeluaran"
            value={formatRupiah(totalPengeluaran)}
            subtitle="Umum + PMB + Kos"
            tone="rose"
            icon={<ArrowUpRight className="h-5 w-5" />}
          />
          <StatCard
            title="Saldo Total"
            value={formatRupiah(totalSaldo)}
            isNegative={totalSaldo < 0}
            tone="blue"
            icon={<Wallet className="h-5 w-5" />}
          />
          <StatCard
            title="Saldo Tabungan Santri"
            value={formatRupiah(saldoTabungan)}
            isNegative={saldoTabungan < 0}
            tone="purple"
            icon={<Coins className="h-5 w-5" />}
          />
        </div>
      </section>
    </div>
  );
}

async function RoleSpecificDashboard({ session }: { session: SessionPayload }) {
  if (session.role === "admin") {
    return <AdminDashboard />;
  }

  if (session.role === "santri") {
    const idSiswa = session.idSiswa ?? 0;
    const [
      profilRow,
      tagihanBulananRow,
      sudahBayarBulananRow,
      tagihanBebasRow,
      sudahBayarBebasRow,
      tabunganRow,
      infoRes,
    ] = await Promise.all([
      queryScalar(
        sql`SELECT s.nisSiswa, s.nmSiswa, k.nmKelas, s.NamaPembinaKamar, s.NamaPembinaAsrama FROM siswa s LEFT JOIN kelas_siswa k ON s.idKelas = k.idKelas WHERE s.idSiswa = ${idSiswa} LIMIT 1`
      ),
      queryScalar(
        sql`SELECT COALESCE(SUM(jumlahBayar), 0) AS total FROM tagihan_bulanan WHERE statusBayar = '0' AND idSiswa = ${idSiswa}`
      ),
      queryScalar(
        sql`SELECT COALESCE(SUM(jumlahBayar), 0) AS total FROM tagihan_bulanan WHERE statusBayar = '1' AND idSiswa = ${idSiswa}`
      ),
      queryScalar(
        sql`SELECT COALESCE(SUM(totalTagihan), 0) AS total FROM tagihan_bebas WHERE idSiswa = ${idSiswa}`
      ),
      queryScalar(
        sql`SELECT COALESCE(SUM(tbb.jumlahBayar), 0) AS total FROM tagihan_bebas tb INNER JOIN tagihan_bebas_bayar tbb ON tb.idTagihanBebas = tbb.idTagihanBebas WHERE tb.idSiswa = ${idSiswa}`
      ),
      queryScalar(
        sql`SELECT COALESCE(SUM(debit), 0) AS debit, COALESCE(SUM(kredit), 0) AS kredit FROM transaksi WHERE idSiswa = ${String(idSiswa)}`
      ),
      db.execute(sql`SELECT id, pesan, tanggal FROM info ORDER BY id DESC LIMIT 3`),
    ]);

    const sisaBulanan = Number(tagihanBulananRow.total ?? 0);
    const lunasBulanan = Number(sudahBayarBulananRow.total ?? 0);
    const totalBebas = Number(tagihanBebasRow.total ?? 0);
    const lunasBebas = Number(sudahBayarBebasRow.total ?? 0);
    const sisaBebas = Math.max(0, totalBebas - lunasBebas);
    const saldoTabungan = Number(tabunganRow.debit ?? 0) - Number(tabunganRow.kredit ?? 0);
    const infoRows = infoRes[0] as unknown as Array<{
      id: number;
      pesan: string;
      tanggal: string;
    }>;

    return (
      <div className="space-y-6">
        <div className="rounded-2xl bg-gradient-to-r from-emerald-700 to-teal-700 p-5 text-white shadow-sm">
          <p className="text-xs font-medium text-emerald-100">Ahlan Wasahlan</p>
          <h2 className="mt-0.5 text-xl font-bold">
            {String(profilRow.nmSiswa ?? session.namaLengkap)}
          </h2>
          <div className="mt-2 flex flex-wrap gap-2 text-xs text-emerald-50">
            <span className="rounded-lg bg-white/15 px-2.5 py-1">
              NIS: {String(profilRow.nisSiswa ?? session.username)}
            </span>
            <span className="rounded-lg bg-white/15 px-2.5 py-1">
              Kelas: {String(profilRow.nmKelas ?? "-")}
            </span>
            {Boolean(profilRow.NamaPembinaAsrama) && (
              <span className="rounded-lg bg-white/15 px-2.5 py-1">
                Asrama: {String(profilRow.NamaPembinaAsrama)}
              </span>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Sisa Tagihan Bulanan"
            value={formatRupiah(sisaBulanan)}
            subtitle={`Sudah dibayar: ${formatRupiah(lunasBulanan)}`}
            tone="rose"
            icon={<Receipt className="h-5 w-5" />}
          />
          <StatCard
            title="Sisa Tagihan Bebas"
            value={formatRupiah(sisaBebas)}
            subtitle={`Total: ${formatRupiah(totalBebas)}`}
            tone="amber"
            icon={<Wallet className="h-5 w-5" />}
          />
          <StatCard
            title="Total Sudah Dibayar"
            value={formatRupiah(lunasBulanan + lunasBebas)}
            tone="emerald"
            icon={<Banknote className="h-5 w-5" />}
          />
          <StatCard
            title="Saldo Tabungan"
            value={formatRupiah(saldoTabungan)}
            tone="blue"
            icon={<Coins className="h-5 w-5" />}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Link
            href="/santri/tagihan"
            className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center text-xs font-semibold text-slate-700 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Receipt className="h-6 w-6 text-emerald-700" />
            Tagihan &amp; Histori
          </Link>
          <Link
            href="/santri/upload-bukti"
            className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center text-xs font-semibold text-slate-700 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Upload className="h-6 w-6 text-emerald-700" />
            Upload Bukti Transfer
          </Link>
          <Link
            href="/santri/tabungan"
            className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center text-xs font-semibold text-slate-700 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Coins className="h-6 w-6 text-emerald-700" />
            Riwayat Tabungan
          </Link>
          <Link
            href="/santri/biodata"
            className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center text-xs font-semibold text-slate-700 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <GraduationCap className="h-6 w-6 text-emerald-700" />
            Biodata &amp; Pembina
          </Link>
        </div>

        {infoRows.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900">Informasi Pondok Terbaru</h3>
            <div className="mt-3 space-y-2.5">
              {infoRows.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5"
                >
                  <p className="text-xs text-slate-700">{item.pesan}</p>
                  <p className="mt-1 text-[10px] text-slate-600">{item.tanggal}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (session.role === "pembangunan") {
    const row = await queryScalar(
      sql`SELECT COALESCE(SUM(penerimaan), 0) AS masuk, COALESCE(SUM(pengeluaran), 0) AS keluar FROM jurnal_pembangunan`
    );
    const masuk = Number(row.masuk ?? 0);
    const keluar = Number(row.keluar ?? 0);
    return (
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Pemasukan Pembangunan"
          value={formatRupiah(masuk)}
          tone="emerald"
          icon={<ArrowDownLeft className="h-5 w-5" />}
        />
        <StatCard
          title="Pengeluaran Pembangunan"
          value={formatRupiah(keluar)}
          tone="rose"
          icon={<ArrowUpRight className="h-5 w-5" />}
        />
        <StatCard
          title="Saldo Pembangunan"
          value={formatRupiah(masuk - keluar)}
          isNegative={masuk - keluar < 0}
          tone="blue"
          icon={<Wallet className="h-5 w-5" />}
        />
      </div>
    );
  }

  if (session.role === "kosmakan") {
    const row = await queryScalar(
      sql`SELECT COALESCE(SUM(penerimaan), 0) AS masuk, COALESCE(SUM(pengeluaran), 0) AS keluar FROM jurnal_kos`
    );
    const masuk = Number(row.masuk ?? 0);
    const keluar = Number(row.keluar ?? 0);
    return (
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Pemasukan Kos / Makan"
          value={formatRupiah(masuk)}
          tone="emerald"
          icon={<ArrowDownLeft className="h-5 w-5" />}
        />
        <StatCard
          title="Pengeluaran Kos / Makan"
          value={formatRupiah(keluar)}
          tone="rose"
          icon={<ArrowUpRight className="h-5 w-5" />}
        />
        <StatCard
          title="Saldo Kos / Makan"
          value={formatRupiah(masuk - keluar)}
          isNegative={masuk - keluar < 0}
          tone="blue"
          icon={<Wallet className="h-5 w-5" />}
        />
      </div>
    );
  }

  if (session.role === "tabungan") {
    const [row, nasabahRow] = await Promise.all([
      queryScalar(
        sql`SELECT COALESCE(SUM(debit), 0) AS debit, COALESCE(SUM(kredit), 0) AS kredit FROM transaksi`
      ),
      queryScalar(sql`SELECT COUNT(*) AS total FROM siswa WHERE statusSiswa = 'Aktif'`),
    ]);
    const debit = Number(row.debit ?? 0);
    const kredit = Number(row.kredit ?? 0);
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Setoran (Debit)"
          value={formatRupiah(debit)}
          tone="emerald"
          icon={<ArrowDownLeft className="h-5 w-5" />}
        />
        <StatCard
          title="Total Penarikan (Kredit)"
          value={formatRupiah(kredit)}
          tone="rose"
          icon={<ArrowUpRight className="h-5 w-5" />}
        />
        <StatCard
          title="Saldo Tabungan"
          value={formatRupiah(debit - kredit)}
          isNegative={debit - kredit < 0}
          tone="blue"
          icon={<Coins className="h-5 w-5" />}
        />
        <StatCard
          title="Santri Aktif"
          value={Number(nasabahRow.total ?? 0).toLocaleString("id-ID")}
          tone="amber"
          icon={<Users className="h-5 w-5" />}
        />
      </div>
    );
  }

  if (session.role === "masterdata") {
    const [siswaRow, kelasRow, guruRow, abdiRow] = await Promise.all([
      queryScalar(sql`SELECT COUNT(*) AS total FROM siswa WHERE statusSiswa = 'Aktif'`),
      queryScalar(sql`SELECT COUNT(*) AS total FROM kelas_siswa`),
      queryScalar(sql`SELECT COUNT(*) AS total FROM rb_guru`),
      queryScalar(sql`SELECT COUNT(*) AS total FROM rb_pengabdian`),
    ]);
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Santri Aktif"
          value={Number(siswaRow.total ?? 0).toLocaleString("id-ID")}
          tone="emerald"
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          title="Total Kelas"
          value={String(kelasRow.total ?? 0)}
          tone="blue"
          icon={<Building2 className="h-5 w-5" />}
        />
        <StatCard
          title="Data Guru"
          value={String(guruRow.total ?? 0)}
          tone="amber"
          icon={<GraduationCap className="h-5 w-5" />}
        />
        <StatCard
          title="Data Pengabdian"
          value={String(abdiRow.total ?? 0)}
          tone="purple"
          icon={<UserCheck className="h-5 w-5" />}
        />
      </div>
    );
  }

  // pembayaran
  const [bulananRow, bebasRow, buktiBulananRow, buktiBebasRow] = await Promise.all([
    queryScalar(
      sql`SELECT COALESCE(SUM(jumlahBayar), 0) AS total FROM tagihan_bulanan WHERE statusBayar = '1'`
    ),
    queryScalar(sql`SELECT COALESCE(SUM(jumlahBayar), 0) AS total FROM tagihan_bebas_bayar`),
    queryScalar(
      sql`SELECT COUNT(*) AS total FROM tagihan_bulanan WHERE statusBayar = '0' AND foto_bukti1 IS NOT NULL AND foto_bukti1 <> ''`
    ),
    queryScalar(
      sql`SELECT COUNT(*) AS total FROM tagihan_bebas WHERE statusBayar <> '2' AND foto_bukti1 IS NOT NULL AND foto_bukti1 <> ''`
    ),
  ]);

  const totalBuktiMenunggu =
    Number(buktiBulananRow.total ?? 0) + Number(buktiBebasRow.total ?? 0);

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <StatCard
        title="Pembayaran Bulanan Lunas"
        value={formatRupiah(Number(bulananRow.total ?? 0))}
        tone="emerald"
        icon={<Receipt className="h-5 w-5" />}
      />
      <StatCard
        title="Pembayaran Bebas Masuk"
        value={formatRupiah(Number(bebasRow.total ?? 0))}
        tone="blue"
        icon={<Banknote className="h-5 w-5" />}
      />
      <StatCard
        title="Bukti Transfer Menunggu"
        value={String(totalBuktiMenunggu)}
        subtitle="Tagihan bulanan & bebas dengan bukti upload"
        tone="amber"
        icon={<Upload className="h-5 w-5" />}
      />
    </div>
  );
}

async function DashboardContent({ searchParams }: DashboardPageProps) {
  const session = await requireSession();
  const params = await searchParams;
  const now = new Date();

  return (
    <div className="space-y-6">
      {params.error === "forbidden" && (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            Anda tidak memiliki hak akses ke halaman tersebut ({ROLE_LABELS[session.role]}).
          </span>
        </div>
      )}

      <div className="flex flex-col justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-slate-500">{formatTanggalIndo(now)}</p>
          <h1 className="text-lg font-bold text-slate-900">
            {getSalamWaktu(now)}, {session.namaLengkap}
          </h1>
        </div>
        <span className="inline-flex w-fit items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          {ROLE_LABELS[session.role]}
        </span>
      </div>

      <RoleSpecificDashboard session={session} />
    </div>
  );
}

export default function DashboardPage(props: DashboardPageProps) {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Memuat ringkasan dashboard...
        </div>
      }
    >
      <DashboardContent {...props} />
    </Suspense>
  );
}
