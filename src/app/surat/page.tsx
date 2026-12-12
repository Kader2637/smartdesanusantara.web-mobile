"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  FilePlus2,
  FileSearch,
  FileText,
  HeartHandshake,
  Briefcase,
  MapPin,
  ArrowRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/utils";
import { HeaderArtwork } from "@/components/HeaderArtwork";
import { useRealtimeRevision } from "@/components/RealtimeProvider";

const CAT_STYLES: Record<string, { bg: string; icon: any }> = {
  SPRT: { bg: "bg-[#1E4E8C]", icon: FileText },
  SKTM: { bg: "bg-[#F59E0B]", icon: HeartHandshake },
  SKU: { bg: "bg-[#EA580C]", icon: Briefcase },
  SKD: { bg: "bg-[#16A34A]", icon: MapPin },
};

export default function SuratOnlinePage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [letters, setLetters] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const realtimeRevision = useRealtimeRevision("letters", "letter_categories");

  useEffect(() => {
    const loadData = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const [catRes, letRes] = await Promise.all([
        supabase
          .from("letter_categories")
          .select("*")
          .eq("is_active", true)
          .order("name"),
        user
          ? supabase
              .from("letters")
              .select("*, letter_categories(name)")
              .eq("user_id", user.id)
              .order("created_at", { ascending: false })
          : Promise.resolve({ data: [] }),
      ]);

      if (catRes.data) setCategories(catRes.data);
      if (letRes.data) setLetters(letRes.data);
      setLoading(false);
    };
    loadData();
  }, [realtimeRevision]);

  const filteredLetters = letters.filter((l) => {
    const matchStatus =
      statusFilter === "all" ||
      (statusFilter === "proses" &&
        ["diverifikasi", "diproses", "disetujui"].includes(l.status)) ||
      l.status === statusFilter;
    const matchSearch =
      l.registration_number.toLowerCase().includes(search.toLowerCase()) ||
      (l.letter_categories?.name || "")
        .toLowerCase()
        .includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC]">
      {/* Navy Header */}
      <div className="relative isolate overflow-hidden rounded-b-[24px] bg-[#122E53] px-4 pb-5 pt-4 text-white">
        <HeaderArtwork variant="ledger" compact className="right-4 top-2" />
        <div className="relative z-10">
        <div className="flex items-center gap-2.5 mb-3">
          <Link
            href="/"
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <h1 className="text-base font-bold">Surat Online</h1>
          </div>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari jenis surat..."
            className="w-full pl-9 pr-3.5 py-2 text-xs text-slate-900 bg-white rounded-full focus:outline-none"
          />
        </div>
      </div>

      <div className="p-4 space-y-5">
        {/* 2 Dark Navy Action Cards (Matches Reference Image 2) */}
        <div className="grid grid-cols-2 gap-2.5">
          <Link
            href="/surat/ajukan"
            className="bg-[#122E53] text-white rounded-2xl p-3.5 flex items-center gap-2.5 shadow-sm hover:bg-[#1B3D68] transition-colors"
          >
            <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <FilePlus2 className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold leading-tight">
              Buat Pengajuan Surat
            </span>
          </Link>
          <Link
            href="/surat/lacak"
            className="bg-[#122E53] text-white rounded-2xl p-3.5 flex items-center justify-between gap-2 shadow-sm hover:bg-[#1B3D68] transition-colors"
          >
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <FileSearch className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold leading-tight">
                Lacak Surat Anda
              </span>
            </div>
            <ArrowRight className="w-4 h-4 shrink-0 text-blue-200" />
          </Link>
        </div>

        {/* Kategori Surat 2x2 Grid with Colorful Circular Icons */}
        <div>
          <h2 className="text-xs font-bold text-slate-900 mb-2.5">
            Kategori Surat
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            {categories.map((cat) => {
              const st = CAT_STYLES[cat.code] || {
                bg: "bg-[#1E4E8C]",
                icon: FileText,
              };
              const Icon = st.icon;
              return (
                <Link
                  key={cat.id}
                  href={`/surat/ajukan?category=${cat.id}`}
                  className="bg-white border border-slate-200/80 rounded-2xl p-3.5 flex flex-col items-center text-center shadow-2xs hover:border-[#122E53]/50 transition-colors"
                >
                  <div
                    className={`w-10 h-10 rounded-full ${st.bg} text-white flex items-center justify-center mb-2 shadow-xs`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-800 leading-snug">
                    {cat.name}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Riwayat Pengajuan */}
        <div>
          <h2 className="text-xs font-bold text-slate-900 mb-2.5">
            Riwayat Pengajuan
          </h2>
          <div className="flex gap-1.5 mb-3 overflow-x-auto no-scrollbar">
            {[
              { id: "all", label: "Semua" },
              { id: "menunggu", label: "Menunggu" },
              { id: "proses", label: "Sedang Diproses" },
              { id: "selesai", label: "Selesai" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                  statusFilter === tab.id
                    ? "bg-[#122E53] text-white"
                    : "bg-white border border-slate-200 text-slate-600"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="h-20 bg-slate-200/60 animate-pulse rounded-2xl" />
          ) : filteredLetters.length === 0 ? (
            <div className="rounded-[24px] border border-dashed border-slate-300 bg-white px-5 py-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF4F2] text-[#247C79]">
                <FileSearch className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-xs font-bold text-slate-800">
                {letters.length === 0
                  ? "Belum ada pengajuan surat"
                  : "Tidak ada surat yang cocok"}
              </h3>
              <p className="mx-auto mt-1 max-w-[250px] text-[10px] leading-relaxed text-slate-500">
                {letters.length === 0
                  ? "Pengajuan yang Anda kirim akan tampil di sini agar mudah dipantau."
                  : "Coba ubah kata pencarian atau pilih filter status lainnya."}
              </p>
              {letters.length === 0 && (
                <Link
                  href="/surat/ajukan"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#17436A] px-4 py-2.5 text-[10px] font-bold text-white transition hover:bg-[#20587B]"
                >
                  Buat pengajuan
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredLetters.map((l) => (
                <Link
                  key={l.id}
                  href={`/surat/lacak?reg=${l.registration_number}`}
                  className="bg-white border border-slate-200 rounded-2xl p-3.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {l.letter_categories?.name || "Surat"}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {l.registration_number} • {formatDate(l.created_at)}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full capitalize shrink-0 ${
                      l.status === "selesai" || l.status === "disetujui"
                        ? "bg-[#16A34A] text-white"
                        : l.status === "ditolak"
                        ? "bg-red-600 text-white"
                        : "bg-[#D97706] text-white"
                    }`}
                  >
                    {l.status === "diproses" ? "Sedang Diproses" : l.status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
