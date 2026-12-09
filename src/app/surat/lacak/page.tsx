"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Search,
  Check,
  Hourglass,
  FileText,
  FileDown,
  MessageSquare,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime } from "@/lib/utils";

function LacakSuratContent() {
  const searchParams = useSearchParams();
  const initialReg = searchParams.get("reg") || "";

  const [query, setQuery] = useState(initialReg);
  const [letter, setLetter] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const searchLetter = async (reg: string) => {
    if (!reg.trim()) return;
    setLoading(true);
    setNotFound(false);
    const supabase = createClient();
    const { data } = await supabase
      .from("letters")
      .select("*, letter_categories(name)")
      .ilike("registration_number", reg.trim())
      .single();

    if (data) {
      setLetter(data);
    } else {
      setLetter(null);
      setNotFound(true);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (initialReg) {
      searchLetter(initialReg);
    }
  }, [initialReg]);

  const statusOrder = [
    "menunggu",
    "diverifikasi",
    "diproses",
    "disetujui",
    "selesai",
  ];
  const currentIdx = letter ? statusOrder.indexOf(letter.status) : -1;

  const steps = [
    {
      title: "Pengajuan Terkirim",
      subtitle: letter ? formatDateTime(letter.created_at) : "",
      desc: "Surat Anda telah berhasil diajukan oleh pemohon.",
      state: currentIdx >= 0 ? "done" : "pending",
    },
    {
      title: "Verifikasi Dokumen",
      subtitle: letter?.verified_at
        ? formatDateTime(letter.verified_at)
        : currentIdx >= 1
        ? "Terverifikasi"
        : "Menunggu Verifikasi",
      desc: "Dokumen telah diperiksa dan dinyatakan lengkap oleh staf desa.",
      state: currentIdx >= 1 ? "done" : currentIdx === 0 ? "active" : "pending",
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
    if (letter?.result_file_url) {
      window.open(letter.result_file_url, "_blank");
      return;
    }
    const w = window.open("", "_blank");
    if (w) {
      w.document.write(`
        <html><head><title>Surat Resmi - ${letter.registration_number}</title></head>
        <body style="font-family: Arial, sans-serif; padding: 40px; max-width: 700px; margin: auto;">
          <div style="text-align: center; border-bottom: 3px double #000; padding-bottom: 16px; margin-bottom: 24px;">
            <h2 style="margin:0;">PEMERINTAH DESA NUSANTARA</h2>
            <p style="margin:4px 0; font-size: 13px;">Jl. Raya Balai Desa No. 01, Kecamatan Nusantara</p>
          </div>
          <h3 style="text-align: center; text-decoration: underline;">${letter.letter_categories?.name || "SURAT KETERANGAN"}</h3>
          <p style="text-align: center; font-size: 13px;">Nomor: ${letter.letter_number || letter.registration_number}</p>
          <p style="margin-top: 24px;">Yang bertanda tangan di bawah ini Kepala Desa Nusantara menerangkan bahwa:</p>
          <table style="margin: 16px 0; font-size: 14px;">
            <tr><td style="width: 140px;">Nama</td><td>: <b>${letter.applicant_name}</b></td></tr>
            <tr><td>NIK</td><td>: ${letter.applicant_nik}</td></tr>
            <tr><td>Alamat</td><td>: ${letter.applicant_address || "-"}</td></tr>
            <tr><td>Keperluan</td><td>: ${letter.purpose}</td></tr>
          </table>
          <p>Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya.</p>
          <div style="margin-top: 48px; text-align: right;">
            <p>Desa Nusantara, ${new Date().toLocaleDateString("id-ID")}</p>
            <p style="margin-top: 56px; font-weight: bold;">H. Ahmad Suryadi, S.Sos</p>
          </div>
          <script>window.print();</script>
        </body></html>
      `);
      w.document.close();
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-white">
      {/* Navy Header (Matches Reference Image 1) */}
      <div className="bg-[#122E53] text-white px-4 py-4 flex items-center gap-3">
        <Link
          href="/surat"
          className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="text-base font-bold flex-1 text-center pr-8">
          Lacak Status Surat
        </h1>
      </div>

      <div className="p-4 flex-1 space-y-4">
        {/* Search Input with Navy Square Search Button (Matches Image 1) */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            searchLetter(query);
          }}
          className="flex items-center gap-2 border border-slate-300 rounded-xl p-1 pl-3 bg-white"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nomor registrasi atau jenis surat..."
            className="flex-1 py-1.5 text-xs text-slate-900 bg-transparent focus:outline-none"
          />
          <button
            type="submit"
            className="w-9 h-9 bg-[#122E53] hover:bg-[#1B3D68] text-white rounded-lg flex items-center justify-center shrink-0"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>

        {loading && (
          <div className="h-40 bg-slate-100 animate-pulse rounded-2xl" />
        )}

        {notFound && !loading && (
          <div className="border border-slate-200 rounded-2xl p-6 text-center">
            <p className="text-xs font-bold text-slate-800">
              Nomor registrasi tidak ditemukan
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Contoh nomor registrasi: SR-2026-0001
            </p>
          </div>
        )}

        {letter && !loading && (
          <>
            {/* Info Card */}
            <div className="border border-slate-300 rounded-xl p-3.5 bg-white">
              <p className="text-sm font-bold text-slate-900">
                No. Registrasi: {letter.registration_number}
              </p>
              <p className="text-xs text-slate-700 mt-0.5">
                {letter.letter_categories?.name}
              </p>
              <span
                className={`inline-block mt-2 text-[11px] font-bold px-3 py-0.5 rounded-md capitalize ${
                  letter.status === "selesai" || letter.status === "disetujui"
                    ? "bg-[#16A34A] text-white"
                    : letter.status === "ditolak"
                    ? "bg-[#DC2626] text-white"
                    : "bg-[#B45309] text-white"
                }`}
              >
                {letter.status === "diproses" ? "Sedang Diproses" : letter.status}
              </span>
              {letter.status === "ditolak" && letter.rejection_reason && (
                <p className="mt-2 text-[11px] text-red-600 bg-red-50 p-2 rounded-lg">
                  Alasan penolakan: {letter.rejection_reason}
                </p>
              )}
            </div>

            {/* Timeline with 40px Circular Icons (Matches Reference Image 1) */}
            <div className="py-1 space-y-1">
              {steps.map((s, idx) => (
                <div key={s.title} className="flex gap-3.5">
                  <div className="flex flex-col items-center">
                    {s.state === "done" ? (
                      <div className="w-10 h-10 rounded-full bg-[#122E53] text-white flex items-center justify-center shrink-0">
                        <Check className="w-5 h-5 stroke-[2.5]" />
                      </div>
                    ) : s.state === "active" ? (
                      <div className="w-10 h-10 rounded-full bg-white border-2 border-[#122E53] text-[#122E53] flex items-center justify-center shrink-0">
                        <Hourglass className="w-4 h-4" />
                      </div>
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-slate-200 text-slate-400 flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                    )}
                    {idx < steps.length - 1 && (
                      <div
                        className={`w-0.5 h-10 my-1 ${
                          s.state === "done" ? "bg-[#122E53]" : "bg-slate-200"
                        }`}
                      />
                    )}
                  </div>
                  <div className="pb-3 pt-0.5">
                    <p
                      className={`text-xs font-bold ${
                        s.state === "pending"
                          ? "text-slate-400"
                          : "text-slate-900"
                      }`}
                    >
                      {s.title}
                    </p>
                    <p
                      className={`text-[11px] font-semibold mt-0.5 ${
                        s.state === "pending"
                          ? "text-slate-400"
                          : "text-slate-700"
                      }`}
                    >
                      {s.subtitle}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      {s.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {(letter.status === "disetujui" || letter.status === "selesai") && (
              <button
                onClick={handleDownload}
                className="w-full py-3 bg-[#16A34A] hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2"
              >
                <FileDown className="w-4 h-4" />
                Download Surat Resmi
              </button>
            )}

            <div className="space-y-2 pt-1">
              <Link
                href="/chat"
                className="w-full py-3 bg-[#122E53] hover:bg-[#1B3D68] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2"
              >
                <MessageSquare className="w-4 h-4" />
                Hubungi Admin Desa
              </Link>
              <Link
                href="/"
                className="block w-full py-3 border border-slate-300 bg-white text-slate-800 text-xs font-bold rounded-xl text-center"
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
