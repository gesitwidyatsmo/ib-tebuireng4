"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { Upload } from "lucide-react";
import { formatRupiah } from "@/lib/format";

interface UnpaidBulanan {
  idTagihanBulanan: number;
  nmJenisBayar: string;
  nmTahunAjaran: string | null;
  nmBulan: string | null;
  jumlahBayar: number;
  statusBayar: "0" | "1";
  fotoBukti1: string | null;
  keterangan: string | null;
}

interface UnpaidBebas {
  idTagihanBebas: number;
  nmJenisBayar: string;
  nmTahunAjaran: string | null;
  totalTagihan: number;
  totalDibayar: number;
  statusBayar: "0" | "1" | "2";
  fotoBukti1: string | null;
  keterangan: string | null;
}

export function SantriUploadBuktiClient() {
  const [tipe, setTipe] = useState<"bulanan" | "bebas">("bulanan");
  const [bulananList, setBulananList] = useState<UnpaidBulanan[]>([]);
  const [bebasList, setBebasList] = useState<UnpaidBebas[]>([]);
  const [idTagihan, setIdTagihan] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [file1, setFile1] = useState<File | null>(null);
  const [file2, setFile2] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadTags = useCallback(async () => {
    const res = await fetch("/api/santri/portal?tahun=all");
    const json = (await res.json()) as {
      ok: boolean;
      bulanan?: UnpaidBulanan[];
      bebas?: UnpaidBebas[];
    };
    if (json.ok) {
      const b1 = (json.bulanan ?? []).filter((r) => r.statusBayar === "0");
      const b2 = (json.bebas ?? []).filter((r) => r.statusBayar !== "2");
      setBulananList(b1);
      setBebasList(b2);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/santri/portal?tahun=all")
      .then((r) => r.json())
      .then((json: { ok: boolean; bulanan?: UnpaidBulanan[]; bebas?: UnpaidBebas[] }) => {
        if (!active || !json.ok) return;
        const b1 = (json.bulanan ?? []).filter((r) => r.statusBayar === "0");
        const b2 = (json.bebas ?? []).filter((r) => r.statusBayar !== "2");
        setBulananList(b1);
        setBebasList(b2);
        if (b1.length > 0) setIdTagihan(String(b1[0].idTagihanBulanan));
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!idTagihan || !file1) {
      setBanner({ type: "err", text: "Pilih tagihan dan lampirkan foto bukti transfer." });
      return;
    }
    setBanner(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.set("tipe", tipe);
      fd.set("idTagihan", idTagihan);
      fd.set("keterangan", keterangan);
      fd.set("file1", file1);
      if (file2) fd.set("file2", file2);

      const res = await fetch("/api/santri/upload-bukti", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      setBanner({ type: json.ok ? "ok" : "err", text: json.message ?? "Selesai" });
      if (json.ok) {
        setKeterangan("");
        setFile1(null);
        setFile2(null);
        await loadTags();
      }
    } finally {
      setUploading(false);
    }
  }

  const uploadedItems = [
    ...bulananList
      .filter((x) => Boolean(x.fotoBukti1))
      .map((x) => ({
        key: `bul-${x.idTagihanBulanan}`,
        label: `${x.nmJenisBayar} - ${x.nmBulan}`,
        nominal: x.jumlahBayar,
        foto: x.fotoBukti1 as string,
        ket: x.keterangan,
      })),
    ...bebasList
      .filter((x) => Boolean(x.fotoBukti1))
      .map((x) => ({
        key: `beb-${x.idTagihanBebas}`,
        label: `${x.nmJenisBayar}`,
        nominal: Math.max(0, x.totalTagihan - x.totalDibayar),
        foto: x.fotoBukti1 as string,
        ket: x.keterangan,
      })),
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Upload Bukti Transfer</h1>
        <p className="text-xs text-slate-500">
          Kirim foto struk / bukti transfer pembayaran agar diverifikasi oleh bendahara.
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

      <div className="grid gap-5 lg:grid-cols-5">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-3"
        >
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setTipe("bulanan");
                setIdTagihan(bulananList[0] ? String(bulananList[0].idTagihanBulanan) : "");
              }}
              className={`rounded-lg py-2 ${
                tipe === "bulanan" ? "bg-white text-emerald-700 shadow-xs" : "text-slate-600"
              }`}
            >
              Tagihan Bulanan
            </button>
            <button
              type="button"
              onClick={() => {
                setTipe("bebas");
                setIdTagihan(bebasList[0] ? String(bebasList[0].idTagihanBebas) : "");
              }}
              className={`rounded-lg py-2 ${
                tipe === "bebas" ? "bg-white text-emerald-700 shadow-xs" : "text-slate-600"
              }`}
            >
              Tagihan Bebas
            </button>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Pilih Tagihan *</label>
            <select
              required
              value={idTagihan}
              onChange={(e) => setIdTagihan(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">-- Pilih Tagihan Belum Lunas --</option>
              {tipe === "bulanan"
                ? bulananList.map((b) => (
                    <option key={b.idTagihanBulanan} value={String(b.idTagihanBulanan)}>
                      {b.nmJenisBayar} · {b.nmBulan} ({b.nmTahunAjaran}) — {formatRupiah(b.jumlahBayar)}
                    </option>
                  ))
                : bebasList.map((b) => (
                    <option key={b.idTagihanBebas} value={String(b.idTagihanBebas)}>
                      {b.nmJenisBayar} ({b.nmTahunAjaran}) — Sisa{" "}
                      {formatRupiah(Math.max(0, b.totalTagihan - b.totalDibayar))}
                    </option>
                  ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Foto Bukti Transfer 1 * (JPG/PNG/WEBP, maks 5 MB)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required
              onChange={(e) => setFile1(e.target.files?.[0] ?? null)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Foto Tambahan (opsional)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setFile2(e.target.files?.[0] ?? null)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Catatan / Nama Pengirim Rekening
            </label>
            <textarea
              rows={2}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Mis. Transfer BRI a.n. Ahmad tgl 17 Des 2026"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            <Upload className="h-4 w-4" />
            {uploading ? "Mengunggah..." : "Kirim Bukti Transfer"}
          </button>
        </form>

        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <h2 className="text-sm font-bold text-slate-900">
            Bukti Menunggu Verifikasi ({uploadedItems.length})
          </h2>
          {uploadedItems.length === 0 ? (
            <p className="text-xs text-slate-400">Belum ada bukti yang sedang menunggu.</p>
          ) : (
            uploadedItems.map((item) => (
              <div key={item.key} className="rounded-xl border border-slate-200 p-3">
                <p className="text-xs font-semibold text-slate-900">{item.label}</p>
                <p className="text-[11px] text-emerald-700">{formatRupiah(item.nominal)}</p>
                {item.ket && <p className="mt-1 text-[11px] text-slate-500">{item.ket}</p>}
                <div className="mt-2 overflow-hidden rounded-lg border border-slate-100">
                  <Image
                    src={`/uploads/foto_bukti/${item.foto}`}
                    alt={item.label}
                    width={300}
                    height={200}
                    unoptimized
                    className="h-32 w-full object-cover"
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
