"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  Search,
  Check,
  Hourglass,
  FileText,
  FileDown,
  Loader2,
  MessageSquare,
  SearchX,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime } from "@/lib/utils";
import { HeaderArtwork } from "@/components/HeaderArtwork";
import { useToastStore } from "@/store/cart-store";
import { useRealtimeRevision } from "@/components/RealtimeProvider";

interface TrackedLetter {
  registration_number: string;
  letter_number: string | null;
  status: string;
  created_at: string;
  verified_at: string | null;
  result_file_url: string | null;
  rejection_reason: string | null;
  applicant_name: string;
  applicant_nik: string;
  applicant_address: string | null;
  purpose: string;
  letter_categories: { name: string } | null;
}

const escapeHtml = (value: unknown) =>
  String(value ?? "-").replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });

function LacakSuratContent() {
  const searchParams = useSearchParams();
  const initialReg = searchParams.get("reg") || "";
  const showToast = useToastStore((s) => s.showToast);
  const realtimeRevision = useRealtimeRevision("letters", "letter_categories");
  const lastSearchedRegistration = useRef("");

  const [query, setQuery] = useState(initialReg);
  const [letter, setLetter] = useState<TrackedLetter | null>(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [lookupError, setLookupError] = useState("");

  const searchLetter = useCallback(async (reg: string) => {
    const normalizedReg = reg.trim().toUpperCase();
    if (!normalizedReg) {
      lastSearchedRegistration.current = "";
      setLetter(null);
      setNotFound(false);
      setLookupError("Masukkan nomor registrasi untuk mulai melacak.");
      return;
    }

    lastSearchedRegistration.current = normalizedReg;
    setQuery(normalizedReg);
    setLoading(true);
    setNotFound(false);
    setLookupError("");
    setLetter(null);

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("letters")
        .select("*, letter_categories(name)")
        .eq("registration_number", normalizedReg)
        .maybeSingle();

      if (error) {
        setLookupError("Pencarian belum berhasil. Coba beberapa saat lagi.");
      } else if (data) {
        setLetter(data);
      } else {
        setNotFound(true);
      }
    } catch {
      setLookupError("Pencarian belum berhasil. Coba beberapa saat lagi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const registration = lastSearchedRegistration.current || initialReg;
    if (registration) searchLetter(registration);
  }, [initialReg, realtimeRevision, searchLetter]);

  const statusOrder = [
    "menunggu",
    "diverifikasi",
    "diproses",
    "disetujui",
    "selesai",
  ];
  const currentIdx = letter ? statusOrder.indexOf(letter.status) : -1;
  const isRejected = letter?.status === "ditolak";
  const statusLabels: Record<string, string> = {
    menunggu: "Menunggu verifikasi",
    diverifikasi: "Dokumen terverifikasi",
    diproses: "Sedang diproses",
    disetujui: "Disetujui",
    selesai: "Selesai",
    ditolak: "Ditolak",
  };
  const statusLabel = letter
    ? statusLabels[letter.status] || letter.status
    : "";

  const steps = [
    {
      title: "Pengajuan Terkirim",
      subtitle: letter ? formatDateTime(letter.created_at) : "",
      desc: "Surat Anda telah berhasil diajukan oleh pemohon.",
      state: letter ? "done" : "pending",
    },
    {
      title: "Verifikasi Dokumen",
      subtitle: isRejected
        ? "Pengajuan ditolak"
        : letter?.verified_at
        ? formatDateTime(letter.verified_at)
        : currentIdx >= 1
        ? "Terverifikasi"
        : "Menunggu Verifikasi",
      desc: "Dokumen telah diperiksa dan dinyatakan lengkap oleh staf desa.",
      state: isRejected
        ? "rejected"
        : currentIdx >= 1
        ? "done"
        : currentIdx === 0
        ? "active"
        : "pending",
    },
    {
      title: "Proses Penandatanganan",
      subtitle: currentIdx === 2 ? "Sedang Diproses" : currentIdx >= 3 ? "Selesai" : "Menunggu",
      desc: "Surat sedang dalam proses penandatanganan oleh Kepala Desa.",
      state: currentIdx >= 3 ? "done" : currentIdx === 2 ? "active" : "pending",
    },
    {
      title: "Siap Diambil / Diunduh",
      subtitle: currentIdx >= 3 ? "Siap Diunduh" : "Belum Selesai",
      desc: "Surat dapat diambil di kantor desa atau diunduh secara digital jika sudah selesai.",
      state: currentIdx >= 3 ? "done" : "pending",
    },
  ];

  const handleDownload = () => {
    if (!letter) return;
    if (letter.result_file_url) {
      window.open(letter.result_file_url, "_blank");
      return;
    }
    const w = window.open("", "_blank");
    if (!w) {
      showToast("Izinkan pop-up untuk mencetak surat.", "error");
      return;
    }
    const date = new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    }).format(new Date());
    w.document.write(`
      <!doctype html>
      <html lang="id">
        <head>
          <meta charset="utf-8">
          <title>DEMO - ${escapeHtml(letter.registration_number)}</title>
          <style>
            @page { size: A4; margin: 22mm 24mm 22mm; }
            * { box-sizing: border-box; }
            body { color: #111; font: 12pt/1.65 "Times New Roman", serif; margin: 0; }
            .demo { border: 2px solid #9a3412; color: #9a3412; font: bold 10pt/1.4 Arial, sans-serif; letter-spacing: .08em; padding: 8px; text-align: center; }
            .letterhead { border-bottom: 4px double #111; margin: 12px 0 24px; padding: 0 0 12px; text-align: center; }
            .letterhead h1 { font: bold 15pt/1.3 Arial, sans-serif; margin: 0; }
            .letterhead h2 { font: bold 13pt/1.3 Arial, sans-serif; margin: 4px 0; }
            .letterhead p { font: 10pt/1.4 Arial, sans-serif; margin: 2px 0; }
            .title { margin: 0; text-align: center; text-decoration: underline; text-transform: uppercase; }
            .number { margin: 2px 0 28px; text-align: center; }
            .body-copy { margin: 0 0 14px; text-align: justify; }
            table { border-collapse: collapse; margin: 14px 0 18px; width: 100%; }
            td { padding: 2px 0; vertical-align: top; }
            td:first-child { width: 34%; }
            .signing { margin: 30px 0 0 auto; text-align: center; width: 42%; }
            .signature-demo { border: 1px dashed #9a3412; margin: 10px auto 6px; padding: 4px; width: 220px; }
            .signature-demo img { display: block; filter: grayscale(1); height: 100px; margin: auto; object-fit: contain; opacity: .7; width: 200px; }
            @media print { .demo, .signature-demo { print-color-adjust: exact; -webkit-print-color-adjust: exact; } }
          </style>
        </head>
        <body>
          <div class="demo">DOKUMEN DEMO — SIMULASI — BUKAN TANDA TANGAN RESMI</div>
          <header class="letterhead">
            <h1>PEMERINTAH KABUPATEN NUSANTARA</h1>
            <h2>PEMERINTAH DESA NUSANTARA</h2>
            <p>Jl. Raya Balai Desa No. 01, Desa Nusantara</p>
          </header>
          <h1 class="title">${escapeHtml(letter.letter_categories?.name || "Surat Keterangan")}</h1>
          <p class="number">Nomor: ${escapeHtml(letter.letter_number || letter.registration_number)}</p>
          <p class="body-copy">Data pemohon pada simulasi surat ini adalah sebagai berikut:</p>
          <table>
            <tr><td>Nama Lengkap</td><td>: <strong>${escapeHtml(letter.applicant_name)}</strong></td></tr>
            <tr><td>NIK</td><td>: ${escapeHtml(letter.applicant_nik)}</td></tr>
            <tr><td>Alamat</td><td>: ${escapeHtml(letter.applicant_address)}</td></tr>
            <tr><td>Keperluan</td><td>: ${escapeHtml(letter.purpose)}</td></tr>
          </table>
          <p class="body-copy">Tampilan ini hanya contoh untuk keperluan simulasi dan tidak berlaku sebagai surat resmi.</p>
          <div class="signing">
            <p>Desa Nusantara, ${escapeHtml(date)}</p>
            <div class="signature-demo">
              <img src="${window.location.origin}/images/ttd.png" alt="Gambar dummy untuk simulasi, bukan tanda tangan resmi">
            </div>
          </div>
          <script>window.addEventListener("load", () => window.print(), { once: true });</script>
        </body>
      </html>
    `);
    w.document.close();
  };

  return (
    <div className="flex flex-1 flex-col bg-[#F6F8FC]">
      <header className="relative isolate overflow-hidden rounded-b-[28px] bg-[#102A4C] px-4 pb-5 pt-4 text-white">
        <HeaderArtwork variant="route" className="right-5 top-4" />
        <div className="relative z-10">
        <div className="flex items-center gap-3">
        <Link
          href="/surat"
          aria-label="Kembali ke Surat Online"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 transition hover:bg-white/15"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-cyan-100/75">
              Layanan surat
            </p>
            <h1 className="text-lg font-extrabold tracking-tight">
              Lacak Pengajuan
            </h1>
          </div>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-blue-50/80">
          Pantau perkembangan surat menggunakan nomor registrasi.
        </p>
        </div>
      </header>

      <div className="flex-1 space-y-4 px-4 py-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            searchLetter(query);
          }}
          className="rounded-[24px] border border-slate-200/80 bg-white p-3.5 shadow-[0_8px_24px_rgba(15,35,60,0.05)]"
        >
          <label
            htmlFor="letter-registration"
            className="mb-2 block text-[11px] font-bold text-slate-800"
          >
            Nomor registrasi surat
          </label>
          <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-1.5 transition focus-within:border-[#4C9690] focus-within:ring-2 focus-within:ring-emerald-100">
            <Search className="ml-2 h-4 w-4 shrink-0 text-slate-400" />
            <input
              id="letter-registration"
              type="text"
              value={query}
              onChange={(e) => {
                lastSearchedRegistration.current = "";
                setQuery(e.target.value);
                setNotFound(false);
                setLookupError("");
                if (letter) setLetter(null);
              }}
              placeholder="Contoh: SR-2026-1234"
              autoCapitalize="characters"
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent py-2 text-xs font-semibold uppercase tracking-wide text-slate-900 placeholder:normal-case placeholder:font-normal placeholder:tracking-normal focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#17436A] px-3 text-[10px] font-bold text-white transition hover:bg-[#20587B] disabled:cursor-wait disabled:opacity-70"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-3.5 w-3.5" />
              )}
              Lacak
            </button>
          </div>
          <p className="mt-2 px-1 text-[10px] leading-relaxed text-slate-500">
            Nomor registrasi tercantum pada bukti setelah pengajuan dikirim.
          </p>
        </form>

        {loading && (
          <div className="space-y-3 rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm">
            <div className="h-4 w-2/5 animate-pulse rounded-full bg-slate-200" />
            <div className="h-3 w-1/3 animate-pulse rounded-full bg-slate-100" />
            <div className="mt-5 h-16 animate-pulse rounded-2xl bg-slate-100" />
            <div className="h-16 animate-pulse rounded-2xl bg-slate-100" />
          </div>
        )}

        {!loading && lookupError && (
          <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-700" />
            <p className="text-[11px] leading-relaxed text-amber-900">
              {lookupError}
            </p>
          </div>
        )}

        {!loading && notFound && (
          <div className="rounded-[24px] border border-rose-100 bg-white p-5 text-center shadow-[0_8px_24px_rgba(15,35,60,0.04)]">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <SearchX className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-sm font-extrabold text-slate-900">
              Nomor belum ditemukan
            </h2>
            <p className="mx-auto mt-1 max-w-[270px] text-[11px] leading-relaxed text-slate-500">
              Periksa kembali nomor registrasi{" "}
              <span className="font-bold text-slate-700">{query}</span>. Pastikan
              tidak ada angka atau tanda hubung yang tertinggal.
            </p>
            <Link
              href="/surat"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2.5 text-[10px] font-bold text-[#17436A] transition hover:bg-slate-200"
            >
              Lihat layanan surat
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {!loading && !letter && !notFound && !lookupError && (
          <div className="rounded-[24px] border border-slate-200/80 bg-white px-5 py-6 text-center shadow-[0_8px_24px_rgba(15,35,60,0.04)]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF4F2] text-[#247C79]">
              <FileText className="h-7 w-7" />
            </div>
            <h2 className="mt-3 text-sm font-extrabold text-slate-900">
              Belum ada surat yang dilacak
            </h2>
            <p className="mx-auto mt-1 max-w-[270px] text-[11px] leading-relaxed text-slate-500">
              Masukkan nomor registrasi untuk melihat status dan tahapan
              pengajuan surat Anda.
            </p>
            <Link
              href="/surat/ajukan"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#17436A] px-4 py-2.5 text-[10px] font-bold text-white transition hover:bg-[#20587B]"
            >
              Buat pengajuan surat
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {letter && !loading && (
          <>
            <section className="rounded-[24px] bg-[#102A4C] p-4 text-white">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-cyan-100/75">
                    Detail pengajuan
                  </p>
                  <h2 className="mt-1 text-base font-extrabold leading-snug">
                    {letter.letter_categories?.name || "Surat Desa"}
                  </h2>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-bold ${
                    isRejected
                      ? "bg-rose-400/20 text-rose-100"
                      : letter.status === "selesai" ||
                        letter.status === "disetujui"
                      ? "bg-emerald-400/20 text-emerald-100"
                      : "bg-amber-300/20 text-amber-100"
                  }`}
                >
                  {statusLabel}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-white/15 pt-3">
                <div>
                  <p className="text-[9px] text-blue-100/75">Nomor registrasi</p>
                  <p className="mt-0.5 text-xs font-bold tracking-wide">
                    {letter.registration_number}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[9px] text-blue-100/75">Tanggal pengajuan</p>
                  <p className="mt-0.5 text-[10px] font-semibold">
                    {formatDateTime(letter.created_at)}
                  </p>
                </div>
              </div>
              {isRejected && letter.rejection_reason && (
                <div className="mt-3 rounded-2xl border border-rose-200/20 bg-rose-400/10 p-3">
                  <p className="text-[10px] font-bold text-rose-100">
                    Alasan pengajuan ditolak
                  </p>
                  <p className="mt-1 text-[10px] leading-relaxed text-white/85">
                    {letter.rejection_reason}
                  </p>
                </div>
              )}
            </section>

            <section className="rounded-[24px] border border-slate-200/80 bg-white p-4 shadow-[0_8px_24px_rgba(15,35,60,0.04)]">
              <div className="mb-4">
                <h2 className="text-sm font-extrabold text-slate-900">
                  Perjalanan surat
                </h2>
                <p className="mt-0.5 text-[10px] text-slate-500">
                  Tahapan proses pengajuan Anda
                </p>
              </div>
              <div className="space-y-0.5">
                {steps.map((step, idx) => (
                  <div key={step.title} className="flex gap-3">
                    <div className="flex w-8 shrink-0 flex-col items-center">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full ${
                          step.state === "done"
                            ? "bg-emerald-100 text-emerald-700"
                            : step.state === "active"
                            ? "bg-amber-100 text-amber-700"
                            : step.state === "rejected"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-slate-100 text-slate-400"
                        }`}
                      >
                        {step.state === "done" ? (
                          <Check className="h-4 w-4 stroke-[2.5]" />
                        ) : step.state === "active" ? (
                          <Hourglass className="h-4 w-4" />
                        ) : step.state === "rejected" ? (
                          <XCircle className="h-4 w-4" />
                        ) : (
                          <FileText className="h-4 w-4" />
                        )}
                      </div>
                      {idx < steps.length - 1 && (
                        <div
                          className={`my-1 min-h-8 w-px flex-1 ${
                            step.state === "done"
                              ? "bg-emerald-200"
                              : "bg-slate-200"
                          }`}
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 pb-4 pt-0.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                        <p
                          className={`text-[11px] font-bold ${
                            step.state === "pending"
                              ? "text-slate-400"
                              : step.state === "rejected"
                              ? "text-rose-700"
                              : "text-slate-900"
                          }`}
                        >
                          {step.title}
                        </p>
                        <span className="text-[9px] font-medium text-slate-400">
                          {step.subtitle}
                        </span>
                      </div>
                      <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {(letter.status === "disetujui" || letter.status === "selesai") && (
              <button
                onClick={handleDownload}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
              >
                <FileDown className="w-4 h-4" />
                {letter.result_file_url ? "Buka Surat Selesai" : "Cetak Dokumen DEMO"}
              </button>
            )}

            <div className="space-y-2 pt-1">
              <Link
                href="/chat"
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#17436A] py-3.5 text-xs font-bold text-white transition hover:bg-[#20587B]"
              >
                <MessageSquare className="w-4 h-4" />
                Hubungi Admin Desa
              </Link>
              <Link
                href="/"
                className="block w-full rounded-2xl border border-slate-200 bg-white py-3 text-center text-xs font-bold text-slate-700 transition hover:bg-slate-50"
              >
                Kembali ke Beranda
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function LacakSuratPage() {
  return (
    <Suspense fallback={<div className="p-5 text-xs">Memuat pelacakan...</div>}>
      <LacakSuratContent />
    </Suspense>
  );
}
