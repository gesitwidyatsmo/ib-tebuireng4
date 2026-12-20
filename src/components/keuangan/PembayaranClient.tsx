"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Download,
  Eye,
  MessageCircle,
  Printer,
  Receipt,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { formatRupiah } from "@/lib/format";
import {
  SantriSearchDropdown,
  type SantriSearchDropdownHandle,
} from "./SantriSearchDropdown";

interface BulananSummary {
  idJenisBayar: number;
  nmJenisBayar: string | null;
  nmPosBayar: string | null;
  idTahunAjaran: number | null;
  nmTahunAjaran: string | null;
  totalTagihan: number;
  totalLunas: number;
  jumlahBulan: number;
  bulanLunas: number;
  buktiMenunggu: number;
}

interface BulananDetailRow {
  idTagihanBulanan: number;
  idJenisBayar: number;
  idBulan: string;
  nmBulan: string | null;
  jumlahBayar: number;
  totalCicilan: number;
  tglBayar: string | null;
  statusBayar: "0" | "1";
  caraBayar: "Tunai" | "Transfer";
  fotoBukti1: string | null;
  fotoBukti2: string | null;
  fotoBukti3: string | null;
  keterangan: string | null;
}

interface BebasSummary {
  idTagihanBebas: number;
  idJenisBayar: number;
  nmJenisBayar: string | null;
  nmPosBayar: string | null;
  nmTahunAjaran: string | null;
  totalTagihan: number;
  totalDibayar: number;
  statusBayar: "0" | "1" | "2";
  fotoBukti1: string | null;
  fotoBukti2: string | null;
  fotoBukti3: string | null;
  keterangan: string | null;
}

interface BebasHistoryRow {
  idTagihanBebasBayar: number;
  tglBayar: string | null;
  jumlahBayar: number;
  ketBayar: string | null;
  caraBayar: "Tunai" | "Transfer";
}

interface AntreanRow {
  idTagihan: number;
  tipe: "bulanan" | "bebas";
  idSiswa: number;
  nisSiswa: string;
  nmSiswa: string;
  nmKelas: string | null;
  idJenisBayar: number;
  nmJenisBayar: string;
  nmTahunAjaran: string | null;
  nmBulan: string | null;
  nominal: number;
  fotoBukti1: string | null;
  fotoBukti2: string | null;
  fotoBukti3: string | null;
  keterangan: string | null;
}

interface TunggakanRow {
  idSiswa: number;
  nisSiswa: string;
  nmSiswa: string;
  nmKelas: string;
  nmOrtu?: string;
  noHpOrtu?: string;
  tunggakanBulanan: number;
  tunggakanBebas: number;
  totalTunggakan: number;
}

interface RekapKasirItem {
  idTx: number;
  tipe: string;
  tgl: string;
  waktu: string;
  idSiswa: number;
  nisSiswa: string;
  nmSiswa: string;
  nmKelas: string;
  idJenisBayar: number;
  nmJenisBayar: string;
  keterangan: string;
  nominal: number;
  caraBayar: string;
  idTagihanBebas?: number;
}

function buildWaLink(rawPhone: string | null | undefined, message: string): string | null {
  const digits = (rawPhone ?? "").replace(/[^0-9]/g, "");
  if (!digits) return null;
  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

interface KelasOption {
  idKelas: number;
  nmKelas: string | null;
}

interface TahunOption {
  idTahunAjaran: number;
  nmTahunAjaran: string | null;
}

export function PembayaranClient() {
  const [tab, setTab] = useState<"kasir" | "verifikasi" | "tunggakan" | "rekap_harian">("kasir");
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [tahunList, setTahunList] = useState<TahunOption[]>([]);
  const [kelasList, setKelasList] = useState<KelasOption[]>([]);

  // Kasir search
  const dropdownRef = useRef<SantriSearchDropdownHandle>(null);
  const [selectedSiswa, setSelectedSiswa] = useState<{
    idSiswa: number;
    nisSiswa: string | null;
    nmSiswa: string | null;
    nmKelas: string | null;
    saldo: number;
    nmOrtu?: string | null;
    noHpOrtu?: string | null;
    noHpSiswa?: string | null;
  } | null>(null);
  const [kasirTahun, setKasirTahun] = useState("all");
  const [bulananGroups, setBulananGroups] = useState<BulananSummary[]>([]);
  const [bebasList, setBebasList] = useState<BebasSummary[]>([]);

  // Bulanan detail drawer/modal
  const [activeBulananJenis, setActiveBulananJenis] = useState<BulananSummary | null>(null);
  const [bulananDetails, setBulananDetails] = useState<BulananDetailRow[]>([]);
  const [selectedBulanIds, setSelectedBulanIds] = useState<number[]>([]);
  const [batchCaraBayar, setBatchCaraBayar] = useState<"Tunai" | "Transfer">("Tunai");
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [cicilAmounts, setCicilAmounts] = useState<Record<number, string>>({});

  // Bebas detail modal
  const [activeBebas, setActiveBebas] = useState<BebasSummary | null>(null);
  const [bebasHistory, setBebasHistory] = useState<BebasHistoryRow[]>([]);
  const [bebasForm, setBebasForm] = useState({
    jumlahBayar: "",
    tglBayar: new Date().toISOString().slice(0, 10),
    caraBayar: "Tunai" as "Tunai" | "Transfer",
    ketBayar: "Angsuran",
  });

  // Verifikasi antrean
  const [antreanBulanan, setAntreanBulanan] = useState<AntreanRow[]>([]);
  const [antreanBebas, setAntreanBebas] = useState<AntreanRow[]>([]);
  const [previewBukti, setPreviewBukti] = useState<{
    title: string;
    images: string[];
    keterangan: string | null;
  } | null>(null);
  const [rejectModal, setRejectModal] = useState<{
    row: AntreanRow;
    alasan: string;
  } | null>(null);

  // Tunggakan
  const [tunggakanKelas, setTunggakanKelas] = useState("all");
  const [tunggakanTahun, setTunggakanTahun] = useState("all");
  const [tunggakanRows, setTunggakanRows] = useState<TunggakanRow[]>([]);

  // Rekap Kasir Harian
  const todayStr = new Date().toISOString().slice(0, 10);
  const [rekapTgl1, setRekapTgl1] = useState(todayStr);
  const [rekapTgl2, setRekapTgl2] = useState(todayStr);
  const [rekapItems, setRekapItems] = useState<RekapKasirItem[]>([]);
  const [rekapSummary, setRekapSummary] = useState({
    totalTunai: 0,
    totalTransfer: 0,
    totalKeseluruhan: 0,
    jumlahTransaksi: 0,
  });
  const [rekapLoadedKey, setRekapLoadedKey] = useState<string>("");
  const currentRekapKey = `${rekapTgl1}|${rekapTgl2}`;
  const rekapLoading = tab === "rekap_harian" && rekapLoadedKey !== currentRekapKey;

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/master/tahun-ajaran").then((r) => r.json()),
      fetch("/api/master/kelas").then((r) => r.json()),
    ]).then(([tRes, kRes]) => {
      if (!active) return;
      if (tRes.ok) setTahunList(tRes.data ?? []);
      if (kRes.ok) setKelasList(kRes.data ?? []);
    });
    return () => {
      active = false;
    };
  }, []);

  const loadStudentTagihan = useCallback(async (idSiswa: number, tahunFilter: string) => {
    const res = await fetch(
      `/api/keuangan/pembayaran?idSiswa=${idSiswa}&idTahunAjaran=${encodeURIComponent(
        tahunFilter
      )}`
    );
    const json = (await res.json()) as {
      ok: boolean;
      santri?: {
        idSiswa: number;
        nisSiswa: string | null;
        nmSiswa: string | null;
        nmKelas: string | null;
        saldo: number;
        nmOrtu?: string | null;
        noHpOrtu?: string | null;
        noHpSiswa?: string | null;
      };
      bulanan?: BulananSummary[];
      bebas?: BebasSummary[];
    };
    if (json.ok && json.santri) {
      setSelectedSiswa(json.santri);
      setBulananGroups(json.bulanan ?? []);
      setBebasList(json.bebas ?? []);
    }
  }, []);

  const loadBulananDetail = useCallback(async (idSiswa: number, jenis: BulananSummary) => {
    setActiveBulananJenis(jenis);
    setSelectedBulanIds([]);
    const res = await fetch(
      `/api/keuangan/pembayaran/bulanan?idSiswa=${idSiswa}&idJenisBayar=${jenis.idJenisBayar}`
    );
    const json = (await res.json()) as { ok: boolean; data?: BulananDetailRow[] };
    if (json.ok && json.data) {
      setBulananDetails(json.data);
      const map: Record<number, string> = {};
      for (const row of json.data) {
        const sisa = Math.max(0, Number(row.jumlahBayar) - Number(row.totalCicilan));
        map[row.idTagihanBulanan] = String(sisa);
      }
      setCicilAmounts(map);
    }
  }, []);

  const loadBebasDetail = useCallback(async (item: BebasSummary) => {
    setActiveBebas(item);
    const res = await fetch(
      `/api/keuangan/pembayaran/bebas?idTagihanBebas=${item.idTagihanBebas}`
    );
    const json = (await res.json()) as { ok: boolean; history?: BebasHistoryRow[] };
    if (json.ok && json.history) {
      setBebasHistory(json.history);
      const sudah = json.history.reduce((s, r) => s + Number(r.jumlahBayar), 0);
      const sisa = Math.max(0, Number(item.totalTagihan) - sudah);
      setBebasForm({
        jumlahBayar: String(sisa),
        tglBayar: new Date().toISOString().slice(0, 10),
        caraBayar: "Tunai",
        ketBayar: sisa > 0 && sudah === 0 ? "Lunas" : "Angsuran",
      });
    }
  }, []);

  const loadAntrean = useCallback(async () => {
    const res = await fetch("/api/keuangan/pembayaran?mode=antrean_bukti");
    const json = (await res.json()) as {
      ok: boolean;
      bulanan?: AntreanRow[];
      bebas?: AntreanRow[];
    };
    if (json.ok) {
      setAntreanBulanan(json.bulanan ?? []);
      setAntreanBebas(json.bebas ?? []);
    }
  }, []);

  useEffect(() => {
    if (tab !== "verifikasi") return;
    let active = true;
    fetch("/api/keuangan/pembayaran?mode=antrean_bukti")
      .then((r) => r.json())
      .then((json: { ok: boolean; bulanan?: AntreanRow[]; bebas?: AntreanRow[] }) => {
        if (!active || !json.ok) return;
        setAntreanBulanan(json.bulanan ?? []);
        setAntreanBebas(json.bebas ?? []);
      });
    return () => {
      active = false;
    };
  }, [tab]);

  useEffect(() => {
    if (tab !== "tunggakan") return;
    let active = true;
    fetch(
      `/api/keuangan/tunggakan?idKelas=${encodeURIComponent(
        tunggakanKelas
      )}&idTahunAjaran=${encodeURIComponent(tunggakanTahun)}`
    )
      .then((r) => r.json())
      .then((json: { ok: boolean; data?: TunggakanRow[] }) => {
        if (active && json.ok) setTunggakanRows(json.data ?? []);
      });
    return () => {
      active = false;
    };
  }, [tab, tunggakanKelas, tunggakanTahun]);

  useEffect(() => {
    if (tab !== "rekap_harian") return;
    let active = true;
    const key = `${rekapTgl1}|${rekapTgl2}`;
    fetch(
      `/api/keuangan/pembayaran?mode=rekap_kasir&tgl1=${encodeURIComponent(
        rekapTgl1
      )}&tgl2=${encodeURIComponent(rekapTgl2)}`
    )
      .then((r) => r.json())
      .then(
        (json: {
          ok: boolean;
          items?: RekapKasirItem[];
          summary?: {
            totalTunai: number;
            totalTransfer: number;
            totalKeseluruhan: number;
            jumlahTransaksi: number;
          };
        }) => {
          if (!active) return;
          if (json.ok) {
            setRekapItems(json.items ?? []);
            if (json.summary) setRekapSummary(json.summary);
          }
          setRekapLoadedKey(key);
        }
      )
      .catch(() => {
        if (active) setRekapLoadedKey(key);
      });
    return () => {
      active = false;
    };
  }, [tab, rekapTgl1, rekapTgl2]);

  function handleCariSantriSubmit(e: FormEvent) {
    e.preventDefault();
    if (selectedSiswa) {
      void loadStudentTagihan(selectedSiswa.idSiswa, kasirTahun);
    } else {
      dropdownRef.current?.open();
    }
  }

  function clearSelectedSiswa() {
    setSelectedSiswa(null);
    setBulananGroups([]);
    setBebasList([]);
    setActiveBulananJenis(null);
    setActiveBebas(null);
  }

  async function handleBulananAction(
    payload:
      | { action: "pay"; idTagihanBulanan: number; caraBayar: "Tunai" | "Transfer" }
      | { action: "pay_batch"; ids: number[]; caraBayar: "Tunai" | "Transfer" }
      | { action: "unpay"; idTagihanBulanan: number; clearCicilan?: boolean }
      | {
          action: "angsur";
          idTagihanBulanan: number;
          jumlahBayar: number;
          caraBayar: "Tunai" | "Transfer";
        }
  ) {
    if (!selectedSiswa || !activeBulananJenis || busy) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/keuangan/pembayaran/bulanan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, tglBayar: payDate }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        await Promise.all([
          loadBulananDetail(selectedSiswa.idSiswa, activeBulananJenis),
          loadStudentTagihan(selectedSiswa.idSiswa, kasirTahun),
        ]);
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setBusy(false);
    }
  }

  async function submitBebasBayar(e: FormEvent) {
    e.preventDefault();
    if (!activeBebas || !selectedSiswa || busy) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/keuangan/pembayaran/bebas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idTagihanBebas: activeBebas.idTagihanBebas,
          jumlahBayar: Number(bebasForm.jumlahBayar || 0),
          tglBayar: bebasForm.tglBayar,
          caraBayar: bebasForm.caraBayar,
          ketBayar: bebasForm.ketBayar,
        }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        await Promise.all([
          loadBebasDetail(activeBebas),
          loadStudentTagihan(selectedSiswa.idSiswa, kasirTahun),
        ]);
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setBusy(false);
    }
  }

  async function deleteBebasBayar(idBayar: number) {
    if (!activeBebas || !selectedSiswa || busy || !confirm("Hapus cicilan ini?")) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/keuangan/pembayaran/bebas?id=${idBayar}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        await Promise.all([
          loadBebasDetail(activeBebas),
          loadStudentTagihan(selectedSiswa.idSiswa, kasirTahun),
        ]);
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setBusy(false);
    }
  }

  async function approveAntreanBulanan(row: AntreanRow) {
    if (busy) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/keuangan/pembayaran/bulanan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "pay",
          idTagihanBulanan: row.idTagihan,
          caraBayar: "Transfer",
        }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) await loadAntrean();
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setBusy(false);
    }
  }

  function rejectAntrean(row: AntreanRow) {
    setRejectModal({ row, alasan: "Bukti transfer tidak valid / buram" });
  }

  async function submitRejectAntrean(e: FormEvent) {
    e.preventDefault();
    if (!rejectModal || busy) return;
    const alasan = rejectModal.alasan.trim();
    if (!alasan) {
      setBanner({ type: "err", text: "Alasan penolakan wajib diisi." });
      return;
    }
    const { row } = rejectModal;
    setBusy(true);
    setBanner(null);
    try {
      const isBulanan = row.tipe === "bulanan";
      const res = await fetch(
        isBulanan ? "/api/keuangan/pembayaran/bulanan" : "/api/keuangan/pembayaran/bebas",
        {
          method: isBulanan ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            isBulanan
              ? { action: "reject_bukti", idTagihanBulanan: row.idTagihan, alasan }
              : { idTagihanBebas: row.idTagihan, alasan }
          ),
        }
      );
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        setRejectModal(null);
        await loadAntrean();
      }
    } catch {
      setBanner({ type: "err", text: "Gagal menghubungi server." });
    } finally {
      setBusy(false);
    }
  }

  function openBuktiPreview(title: string, f1: string | null, f2: string | null, f3: string | null, ket: string | null) {
    const images = [f1, f2, f3]
      .filter((v): v is string => Boolean(v && v.trim()))
      .map((v) => `/uploads/foto_bukti/${v}`);
    setPreviewBukti({ title, images, keterangan: ket });
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Transaksi Pembayaran</h1>
        <p className="text-xs text-slate-500">
          Kasir pembayaran bulanan &amp; bebas, verifikasi bukti transfer santri, dan rekap tunggakan.
        </p>
      </div>

      {banner && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            banner.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {banner.text}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: "kasir", label: "Kasir Pembayaran Santri", icon: Receipt },
          { key: "verifikasi", label: "Verifikasi Bukti Transfer", icon: Upload },
          { key: "tunggakan", label: "Rekap Tunggakan", icon: AlertCircle },
          { key: "rekap_harian", label: "Rekap Kasir Harian", icon: CalendarClock },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key as typeof tab)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === key
                ? "bg-emerald-700 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === "kasir" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <form onSubmit={handleCariSantriSubmit} className="flex flex-wrap items-center gap-3">
              <label className="text-xs font-semibold text-slate-700 sm:w-32">
                NIS / NISN / Nama
              </label>
              <SantriSearchDropdown
                ref={dropdownRef}
                selectedSiswa={selectedSiswa}
                onSelect={(s) => {
                  void loadStudentTagihan(s.idSiswa, kasirTahun);
                }}
                onClear={clearSelectedSiswa}
              />
              <button
                type="submit"
                className="rounded-xl bg-emerald-700 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                Cari Santri
              </button>
            </form>
          </div>

          {selectedSiswa && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
                <div>
                  <p className="text-xs font-medium text-emerald-700">
                    Santri Terpilih · {selectedSiswa.nisSiswa}
                  </p>
                  <h2 className="text-lg font-bold text-slate-900">{selectedSiswa.nmSiswa}</h2>
                  <p className="text-xs text-slate-600">
                    Kelas: {selectedSiswa.nmKelas ?? "-"} · Saldo Tabungan:{" "}
                    <strong>{formatRupiah(selectedSiswa.saldo)}</strong>
                    {selectedSiswa.nmOrtu ? ` · Wali: ${selectedSiswa.nmOrtu}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(() => {
                    const sisaBul = bulananGroups.reduce(
                      (s, g) => s + Math.max(0, Number(g.totalTagihan) - Number(g.totalLunas)),
                      0
                    );
                    const sisaBeb = bebasList.reduce(
                      (s, b) => s + Math.max(0, Number(b.totalTagihan) - Number(b.totalDibayar)),
                      0
                    );
                    const totalSisa = sisaBul + sisaBeb;
                    const waUrl = buildWaLink(
                      selectedSiswa.noHpOrtu || selectedSiswa.noHpSiswa,
                      `Assalamualaikum Wr. Wb. Bapak/Ibu Wali dari ${selectedSiswa.nmSiswa ?? ""} (${selectedSiswa.nisSiswa ?? ""}, Kelas ${selectedSiswa.nmKelas ?? "-"}). Info administrasi saat ini: total sisa tagihan ${formatRupiah(totalSisa)} dan saldo tabungan ${formatRupiah(selectedSiswa.saldo)}. Terima kasih.`
                    );
                    return waUrl ? (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> Kirim Info WA
                      </a>
                    ) : null;
                  })()}
                  <select
                    value={kasirTahun}
                    onChange={(e) => {
                      setKasirTahun(e.target.value);
                      void loadStudentTagihan(selectedSiswa.idSiswa, e.target.value);
                    }}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
                  >
                    <option value="all">Semua Tahun Ajaran</option>
                    {tahunList.map((t) => (
                      <option key={t.idTahunAjaran} value={String(t.idTahunAjaran)}>
                        TA {t.nmTahunAjaran}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                {/* Tagihan Bulanan */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <h3 className="text-sm font-bold text-slate-900">Tagihan Bulanan</h3>
                  <div className="mt-3 space-y-2.5">
                    {bulananGroups.length === 0 ? (
                      <p className="text-xs text-slate-400">Tidak ada tagihan bulanan.</p>
                    ) : (
                      bulananGroups.map((g) => (
                        <div
                          key={g.idJenisBayar}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              {g.nmJenisBayar}
                            </p>
                            <p className="text-xs text-slate-500">
                              TA {g.nmTahunAjaran} · Lunas {g.bulanLunas}/{g.jumlahBulan} bln (
                              {formatRupiah(g.totalLunas)} / {formatRupiah(g.totalTagihan)})
                            </p>
                            {Number(g.buktiMenunggu) > 0 && (
                              <span className="mt-1 inline-block rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                {g.buktiMenunggu} bukti transfer menunggu
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => void loadBulananDetail(selectedSiswa.idSiswa, g)}
                            className="shrink-0 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            Bayar / Detail
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Tagihan Bebas */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <h3 className="text-sm font-bold text-slate-900">Tagihan Bebas / Angsuran</h3>
                  <div className="mt-3 space-y-2.5">
                    {bebasList.length === 0 ? (
                      <p className="text-xs text-slate-400">Tidak ada tagihan bebas.</p>
                    ) : (
                      bebasList.map((b) => {
                        const sisa = Math.max(0, Number(b.totalTagihan) - Number(b.totalDibayar));
                        return (
                          <div
                            key={b.idTagihanBebas}
                            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
                          >
                            <div>
                              <p className="text-sm font-semibold text-slate-900">
                                {b.nmJenisBayar}
                              </p>
                              <p className="text-xs text-slate-500">
                                TA {b.nmTahunAjaran} · Dibayar {formatRupiah(b.totalDibayar)} /{" "}
                                {formatRupiah(b.totalTagihan)}
                              </p>
                              <span
                                className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  b.statusBayar === "2"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : b.statusBayar === "1"
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-rose-50 text-rose-700"
                                }`}
                              >
                                {b.statusBayar === "2"
                                  ? "Lunas"
                                  : `Sisa ${formatRupiah(sisa)}`}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => void loadBebasDetail(b)}
                              className="shrink-0 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                            >
                              Angsuran
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "verifikasi" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900">
              Bukti Transfer Tagihan Bulanan ({antreanBulanan.length})
            </h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Santri</th>
                    <th className="px-3 py-2.5">Pembayaran</th>
                    <th className="px-3 py-2.5">Nominal</th>
                    <th className="px-3 py-2.5">Bukti</th>
                    <th className="px-3 py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {antreanBulanan.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-6 text-center text-slate-400">
                        Tidak ada bukti transfer bulanan yang menunggu.
                      </td>
                    </tr>
                  ) : (
                    antreanBulanan.map((row) => (
                      <tr key={row.idTagihan}>
                        <td className="px-3 py-2.5">
                          <p className="font-semibold text-slate-900">{row.nmSiswa}</p>
                          <p className="text-[11px] text-slate-400">
                            {row.nisSiswa} · {row.nmKelas ?? "-"}
                          </p>
                        </td>
                        <td className="px-3 py-2.5 text-xs">
                          {row.nmJenisBayar} — <strong>{row.nmBulan}</strong> ({row.nmTahunAjaran})
                        </td>
                        <td className="px-3 py-2.5 font-semibold">
                          {formatRupiah(row.nominal)}
                        </td>
                        <td className="px-3 py-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              openBuktiPreview(
                                `${row.nmSiswa} - ${row.nmBulan}`,
                                row.fotoBukti1,
                                row.fotoBukti2,
                                row.fotoBukti3,
                                row.keterangan
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" /> Lihat
                          </button>
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => approveAntreanBulanan(row)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Lunasi
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => rejectAntrean(row)}
                              className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                            >
                              Tolak
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900">
              Bukti Transfer Tagihan Bebas ({antreanBebas.length})
            </h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Santri</th>
                    <th className="px-3 py-2.5">Pembayaran</th>
                    <th className="px-3 py-2.5">Total Tagihan</th>
                    <th className="px-3 py-2.5">Bukti</th>
                    <th className="px-3 py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {antreanBebas.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-6 text-center text-slate-400">
                        Tidak ada bukti transfer bebas yang menunggu.
                      </td>
                    </tr>
                  ) : (
                    antreanBebas.map((row) => (
                      <tr key={row.idTagihan}>
                        <td className="px-3 py-2.5">
                          <p className="font-semibold text-slate-900">{row.nmSiswa}</p>
                          <p className="text-[11px] text-slate-400">
                            {row.nisSiswa} · {row.nmKelas ?? "-"}
                          </p>
                        </td>
                        <td className="px-3 py-2.5 text-xs">
                          {row.nmJenisBayar} ({row.nmTahunAjaran})
                        </td>
                        <td className="px-3 py-2.5 font-semibold">
                          {formatRupiah(row.nominal)}
                        </td>
                        <td className="px-3 py-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              openBuktiPreview(
                                `${row.nmSiswa} - ${row.nmJenisBayar}`,
                                row.fotoBukti1,
                                row.fotoBukti2,
                                row.fotoBukti3,
                                row.keterangan
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" /> Lihat
                          </button>
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setTab("kasir");
                                setKasirTahun("all");
                                void loadStudentTagihan(row.idSiswa, "all");
                              }}
                              className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800"
                            >
                              Catat di Kasir
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => rejectAntrean(row)}
                              className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                            >
                              Tolak
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "tunggakan" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex flex-wrap gap-3">
              <select
                value={tunggakanKelas}
                onChange={(e) => setTunggakanKelas(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
              >
                <option value="all">Semua Kelas</option>
                {kelasList.map((k) => (
                  <option key={k.idKelas} value={String(k.idKelas)}>
                    {k.nmKelas}
                  </option>
                ))}
              </select>
              <select
                value={tunggakanTahun}
                onChange={(e) => setTunggakanTahun(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
              >
                <option value="all">Semua Tahun Ajaran</option>
                {tahunList.map((t) => (
                  <option key={t.idTahunAjaran} value={String(t.idTahunAjaran)}>
                    TA {t.nmTahunAjaran}
                  </option>
                ))}
              </select>
            </div>
            <a
              href={`/api/keuangan/tunggakan?idKelas=${encodeURIComponent(
                tunggakanKelas
              )}&idTahunAjaran=${encodeURIComponent(tunggakanTahun)}&export=xlsx`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Download className="h-3.5 w-3.5" /> Export Excel
            </a>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">NIS</th>
                    <th className="px-4 py-3">Nama Santri</th>
                    <th className="px-4 py-3">Kelas</th>
                    <th className="px-4 py-3">Tunggakan Bulanan</th>
                    <th className="px-4 py-3">Tunggakan Bebas</th>
                    <th className="px-4 py-3">Total Tunggakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tunggakanRows.map((r) => (
                    <tr key={r.idSiswa} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-mono text-xs text-slate-600">
                        {r.nisSiswa}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">{r.nmSiswa}</td>
                      <td className="px-4 py-2.5 text-slate-600">{r.nmKelas}</td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {formatRupiah(r.tunggakanBulanan)}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {formatRupiah(r.tunggakanBebas)}
                      </td>
                      <td className="px-4 py-2.5 font-bold text-rose-700">
                        {formatRupiah(r.totalTunggakan)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "rekap_harian" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Dari Tanggal</label>
                <input
                  type="date"
                  value={rekapTgl1}
                  onChange={(e) => setRekapTgl1(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Sampai Tanggal</label>
                <input
                  type="date"
                  value={rekapTgl2}
                  onChange={(e) => setRekapTgl2(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
                />
              </div>
            </div>
            <Link
              href={`/laporan/cetak?report=rekap_harian&tgl1=${encodeURIComponent(
                rekapTgl1
              )}&tgl2=${encodeURIComponent(rekapTgl2)}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Printer className="h-3.5 w-3.5" /> Cetak Tutup Kas
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <p className="text-xs font-medium text-emerald-700">Total Tunai</p>
              <p className="mt-1 text-lg font-bold text-emerald-900">
                {formatRupiah(rekapSummary.totalTunai)}
              </p>
            </div>
            <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4">
              <p className="text-xs font-medium text-sky-700">Total Transfer</p>
              <p className="mt-1 text-lg font-bold text-sky-900">
                {formatRupiah(rekapSummary.totalTransfer)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-600">
                Total Setoran ({rekapSummary.jumlahTransaksi} transaksi)
              </p>
              <p className="mt-1 text-lg font-bold text-slate-900">
                {formatRupiah(rekapSummary.totalKeseluruhan)}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">Santri</th>
                    <th className="px-4 py-3">Pembayaran</th>
                    <th className="px-4 py-3">Cara</th>
                    <th className="px-4 py-3 text-right">Nominal</th>
                    <th className="px-4 py-3 text-right">Kuitansi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rekapLoading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                        Memuat rekap kasir...
                      </td>
                    </tr>
                  ) : rekapItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                        Belum ada transaksi pada rentang tanggal ini.
                      </td>
                    </tr>
                  ) : (
                    rekapItems.map((it) => (
                      <tr key={`${it.tipe}-${it.idTx}`} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 text-slate-600">{it.tgl}</td>
                        <td className="px-4 py-2.5">
                          <p className="font-semibold text-slate-900">{it.nmSiswa}</p>
                          <p className="text-[11px] text-slate-400">
                            {it.nisSiswa} · {it.nmKelas}
                          </p>
                        </td>
                        <td className="px-4 py-2.5">
                          <p className="font-medium text-slate-800">{it.nmJenisBayar}</p>
                          <p className="text-[11px] text-slate-500">{it.keterangan}</p>
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              it.caraBayar === "Transfer"
                                ? "bg-sky-50 text-sky-700"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {it.caraBayar}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-slate-900">
                          {formatRupiah(it.nominal)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <Link
                            href={
                              it.tipe === "bebas" && it.idTagihanBebas
                                ? `/slip/bebas?id=${it.idTagihanBebas}&bayarId=${it.idTx}`
                                : `/slip/bulanan?siswa=${it.idSiswa}&jenis=${it.idJenisBayar}`
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Printer className="h-3 w-3" /> Struk
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Detail Bulanan */}
      {activeBulananJenis && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {activeBulananJenis.nmJenisBayar} ({activeBulananJenis.nmTahunAjaran})
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedSiswa?.nmSiswa} ({selectedSiswa?.nisSiswa})
                </p>
              </div>
              <div className="flex items-center gap-2">
                {selectedSiswa && (
                  <Link
                    href={`/slip/bulanan?siswa=${selectedSiswa.idSiswa}&jenis=${activeBulananJenis.idJenisBayar}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Printer className="h-3.5 w-3.5 text-emerald-700" />
                    Cetak Slip
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setActiveBulananJenis(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="my-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3">
              <div className="flex items-center gap-2 text-xs">
                <label className="font-medium text-slate-600">Tgl Bayar:</label>
                <input
                  type="date"
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                />
                <select
                  value={batchCaraBayar}
                  onChange={(e) => setBatchCaraBayar(e.target.value as "Tunai" | "Transfer")}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                >
                  <option value="Tunai">Tunai</option>
                  <option value="Transfer">Transfer</option>
                </select>
              </div>
              <button
                type="button"
                disabled={selectedBulanIds.length === 0 || busy}
                onClick={() =>
                  void handleBulananAction({
                    action: "pay_batch",
                    ids: selectedBulanIds,
                    caraBayar: batchCaraBayar,
                  })
                }
                className="rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
              >
                {busy ? "Memproses..." : `Lunasi Terpilih (${selectedBulanIds.length})`}
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-2.5 py-2">Pilih</th>
                    <th className="px-2.5 py-2">Bulan</th>
                    <th className="px-2.5 py-2">Tagihan</th>
                    <th className="px-2.5 py-2">Cicilan</th>
                    <th className="px-2.5 py-2">Status</th>
                    <th className="px-2.5 py-2">Angsur (Rp)</th>
                    <th className="px-2.5 py-2 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bulananDetails.map((row) => {
                    const lunas = row.statusBayar === "1";
                    const sisa = Math.max(0, Number(row.jumlahBayar) - Number(row.totalCicilan));
                    return (
                      <tr key={row.idTagihanBulanan}>
                        <td className="px-2.5 py-2">
                          {!lunas && (
                            <input
                              type="checkbox"
                              checked={selectedBulanIds.includes(row.idTagihanBulanan)}
                              onChange={() =>
                                setSelectedBulanIds((prev) =>
                                  prev.includes(row.idTagihanBulanan)
                                    ? prev.filter((x) => x !== row.idTagihanBulanan)
                                    : [...prev, row.idTagihanBulanan]
                                )
                              }
                            />
                          )}
                        </td>
                        <td className="px-2.5 py-2 font-semibold text-slate-900">
                          {row.nmBulan}
                        </td>
                        <td className="px-2.5 py-2">{formatRupiah(row.jumlahBayar)}</td>
                        <td className="px-2.5 py-2 text-slate-600">
                          {formatRupiah(row.totalCicilan)}
                        </td>
                        <td className="px-2.5 py-2">
                          <span
                            className={`rounded-full px-2 py-0.5 font-semibold ${
                              lunas
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {lunas ? `Lunas (${row.caraBayar})` : "Belum"}
                          </span>
                        </td>
                        <td className="px-2.5 py-2">
                          {!lunas && (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min={1}
                                max={sisa}
                                value={cicilAmounts[row.idTagihanBulanan] ?? ""}
                                onChange={(e) =>
                                  setCicilAmounts({
                                    ...cicilAmounts,
                                    [row.idTagihanBulanan]: e.target.value,
                                  })
                                }
                                className="w-24 rounded-lg border border-slate-300 px-2 py-1 text-xs"
                              />
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void handleBulananAction({
                                    action: "angsur",
                                    idTagihanBulanan: row.idTagihanBulanan,
                                    jumlahBayar: Number(cicilAmounts[row.idTagihanBulanan] || 0),
                                    caraBayar: batchCaraBayar,
                                  })
                                }
                                className="rounded-lg bg-sky-600 px-2 py-1 font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
                              >
                                Angsur
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="px-2.5 py-2 text-right">
                          <div className="inline-flex gap-1">
                            {row.fotoBukti1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  openBuktiPreview(
                                    `${selectedSiswa?.nmSiswa} - ${row.nmBulan}`,
                                    row.fotoBukti1,
                                    row.fotoBukti2,
                                    row.fotoBukti3,
                                    row.keterangan
                                  )
                                }
                                className="rounded-lg border border-slate-200 px-2 py-1 text-slate-700"
                              >
                                Bukti
                              </button>
                            )}
                            {!lunas ? (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void handleBulananAction({
                                    action: "pay",
                                    idTagihanBulanan: row.idTagihanBulanan,
                                    caraBayar: batchCaraBayar,
                                  })
                                }
                                className="rounded-lg bg-emerald-700 px-2.5 py-1 font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                              >
                                Lunasi
                              </button>
                            ) : (
                              <>
                                {selectedSiswa && (
                                  <Link
                                    href={`/slip/bulanan?siswa=${selectedSiswa.idSiswa}&jenis=${activeBulananJenis.idJenisBayar}&idBulanan=${row.idTagihanBulanan}`}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 font-medium text-slate-700 hover:bg-slate-50"
                                  >
                                    <Printer className="h-3 w-3" /> Struk
                                  </Link>
                                )}
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void handleBulananAction({
                                      action: "unpay",
                                      idTagihanBulanan: row.idTagihanBulanan,
                                    })
                                  }
                                  className="rounded-lg border border-rose-200 px-2.5 py-1 font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                                >
                                  Batal
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Detail Bebas */}
      {activeBebas && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">{activeBebas.nmJenisBayar}</h3>
                <p className="text-xs text-slate-500">
                  Total Tagihan: {formatRupiah(activeBebas.totalTagihan)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/slip/bebas?id=${activeBebas.idTagihanBebas}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Printer className="h-3.5 w-3.5 text-emerald-700" />
                  Cetak Slip
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveBebas(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Tanggal</th>
                    <th className="px-3 py-2">Jumlah</th>
                    <th className="px-3 py-2">Cara</th>
                    <th className="px-3 py-2">Keterangan</th>
                    <th className="px-3 py-2 text-right">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bebasHistory.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-4 text-center text-slate-400">
                        Belum ada riwayat cicilan.
                      </td>
                    </tr>
                  ) : (
                    bebasHistory.map((h) => (
                      <tr key={h.idTagihanBebasBayar}>
                        <td className="px-3 py-2">{h.tglBayar?.slice(0, 10) ?? "-"}</td>
                        <td className="px-3 py-2 font-semibold">{formatRupiah(h.jumlahBayar)}</td>
                        <td className="px-3 py-2">{h.caraBayar}</td>
                        <td className="px-3 py-2">{h.ketBayar}</td>
                        <td className="px-3 py-2 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Link
                              href={`/slip/bebas?id=${activeBebas.idTagihanBebas}&bayarId=${h.idTagihanBebasBayar}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <Printer className="h-3 w-3" /> Struk
                            </Link>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void deleteBebasBayar(h.idTagihanBebasBayar)}
                              className="rounded p-1 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <form
              onSubmit={submitBebasBayar}
              className="mt-5 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2"
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Tanggal Bayar
                </label>
                <input
                  type="date"
                  required
                  value={bebasForm.tglBayar}
                  onChange={(e) => setBebasForm({ ...bebasForm, tglBayar: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Nominal Bayar (Rp)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={bebasForm.jumlahBayar}
                  onChange={(e) => setBebasForm({ ...bebasForm, jumlahBayar: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Cara Bayar</label>
                <select
                  value={bebasForm.caraBayar}
                  onChange={(e) =>
                    setBebasForm({
                      ...bebasForm,
                      caraBayar: e.target.value as "Tunai" | "Transfer",
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="Tunai">Tunai</option>
                  <option value="Transfer">Transfer</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Keterangan</label>
                <input
                  type="text"
                  required
                  value={bebasForm.ketBayar}
                  onChange={(e) => setBebasForm({ ...bebasForm, ketBayar: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-emerald-700 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {busy ? "Menyimpan..." : "Simpan Pembayaran"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Preview Bukti */}
      {previewBukti && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">{previewBukti.title}</h3>
              <button
                type="button"
                onClick={() => setPreviewBukti(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {previewBukti.keterangan && (
              <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                Catatan Santri: {previewBukti.keterangan}
              </p>
            )}
            <div className="mt-4 space-y-3">
              {previewBukti.images.length === 0 ? (
                <p className="text-xs text-slate-400">Tidak ada file gambar.</p>
              ) : (
                previewBukti.images.map((src) => (
                  <div key={src} className="overflow-hidden rounded-xl border border-slate-200">
                    <Image
                      src={src}
                      alt="Bukti Transfer"
                      width={600}
                      height={400}
                      unoptimized
                      className="h-auto w-full object-contain"
                    />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Tolak Bukti Transfer */}
      {rejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Tolak Bukti Transfer</h3>
            <p className="mt-1 text-xs text-slate-500">
              {rejectModal.row.nmSiswa} — {rejectModal.row.nmJenisBayar}
              {rejectModal.row.nmBulan ? ` (${rejectModal.row.nmBulan})` : ""}
            </p>
            <form onSubmit={submitRejectAntrean} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Alasan Penolakan *
                </label>
                <textarea
                  rows={3}
                  required
                  value={rejectModal.alasan}
                  onChange={(e) => setRejectModal({ ...rejectModal, alasan: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectModal(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  {busy ? "Memproses..." : "Tolak Bukti"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
