"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Check, ChevronDown, Loader2, Search, X } from "lucide-react";

export interface SiswaPick {
  idSiswa: number;
  nisSiswa: string | null;
  nisnSiswa?: string | null;
  nmSiswa: string | null;
  nmKelas: string | null;
  statusSiswa: string | null;
}

export interface SantriSearchDropdownHandle {
  open: () => void;
}

interface SantriSearchDropdownProps {
  selectedSiswa: {
    idSiswa: number;
    nisSiswa: string | null;
    nmSiswa: string | null;
    nmKelas: string | null;
  } | null;
  onSelect: (siswa: SiswaPick) => void;
  onClear?: () => void;
}

export const SantriSearchDropdown = forwardRef<
  SantriSearchDropdownHandle,
  SantriSearchDropdownProps
>(function SantriSearchDropdown({ selectedSiswa, onSelect, onClear }, ref) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SiswaPick[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => ({
    open: () => setOpen(true),
  }));

  // Close when clicking outside
  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  // Auto-focus search input when opened
  useEffect(() => {
    if (!open) return;
    const id = window.requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(id);
  }, [open]);

  // Fetch matching students when dropdown is open (debounced on query change)
  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();
    const trimmed = query.trim();
    const delay = trimmed === "" ? 0 : 180;

    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/keuangan/pembayaran?mode=search_siswa&q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        const json = (await res.json()) as { ok: boolean; data?: SiswaPick[] };
        if (json.ok) {
          setResults(json.data ?? []);
          setActiveIndex(0);
        }
      } catch (err) {
        if ((err as { name?: string }).name !== "AbortError") {
          setResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, delay);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  // Keep highlighted option scrolled into view
  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      `[data-option-index="${activeIndex}"]`
    );
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  function selectItem(item: SiswaPick) {
    onSelect(item);
    setOpen(false);
    setQuery("");
  }

  function handleSearchKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length === 0 ? 0 : Math.min(prev + 1, results.length - 1)
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = results[activeIndex] ?? results[0];
      if (target) {
        selectItem(target);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    }
  }

  return (
    <div ref={containerRef} className="relative min-w-[240px] flex-1">
      <div className="flex w-full items-center">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className={`flex w-full items-center justify-between gap-2 rounded-xl border bg-white px-3.5 py-2 text-left text-sm transition ${
            open
              ? "border-emerald-600 ring-2 ring-emerald-500/20"
              : "border-slate-300 hover:border-slate-400"
          }`}
        >
          <span className="min-w-0 flex-1 truncate">
            {selectedSiswa ? (
              <span className="font-medium text-slate-900">
                {selectedSiswa.nisSiswa ?? "-"} - {selectedSiswa.nmSiswa}
                {selectedSiswa.nmKelas ? (
                  <span className="ml-1.5 text-xs font-normal text-slate-500">
                    ({selectedSiswa.nmKelas})
                  </span>
                ) : null}
              </span>
            ) : (
              <span className="text-slate-400">- Cari Santri -</span>
            )}
          </span>
          <span className="flex shrink-0 items-center gap-1">
            {selectedSiswa && onClear && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Hapus pilihan santri"
                onClick={(e) => {
                  e.stopPropagation();
                  onClear();
                }}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </span>
            )}
            <ChevronDown
              className={`h-4 w-4 text-slate-400 transition-transform ${
                open ? "rotate-180" : ""
              }`}
            />
          </span>
        </button>
      </div>

      {open && (
        <div className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
          <div className="border-b border-slate-100 bg-slate-50/70 p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Ketik NIS, NISN, atau Nama Santri..."
                className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Bersihkan pencarian"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div
            ref={listRef}
            role="listbox"
            className="max-h-72 overflow-y-auto divide-y divide-slate-100"
          >
            {loading && results.length === 0 ? (
              <div className="flex items-center justify-center gap-2 px-3 py-6 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Mencari santri...
              </div>
            ) : results.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-slate-400">
                Santri tidak ditemukan{query.trim() ? ` untuk "${query.trim()}"` : ""}.
              </div>
            ) : (
              results.map((s, idx) => {
                const isSelected = selectedSiswa?.idSiswa === s.idSiswa;
                const isHighlighted = idx === activeIndex;
                return (
                  <button
                    key={s.idSiswa}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-option-index={idx}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => selectItem(s)}
                    className={`flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-xs transition ${
                      isSelected
                        ? "bg-emerald-50 text-emerald-900"
                        : isHighlighted
                        ? "bg-slate-100 text-slate-900"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">
                        <span className="font-mono text-slate-500">
                          {s.nisSiswa ?? "-"}
                        </span>{" "}
                        - <span className="font-semibold text-slate-900">{s.nmSiswa}</span>
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        Kelas: {s.nmKelas ?? "-"}
                        {s.nisnSiswa ? ` · NISN: ${s.nisnSiswa}` : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          s.statusSiswa === "Aktif"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {s.statusSiswa ?? "-"}
                      </span>
                      {isSelected && <Check className="h-3.5 w-3.5 text-emerald-700" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
});
