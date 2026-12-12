"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, Plus, MapPin, MessageSquare } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/utils";
import { HeaderArtwork } from "@/components/HeaderArtwork";
import { useRealtimeRevision } from "@/components/RealtimeProvider";

export default function AspirasiPage() {
  const [aspirations, setAspirations] = useState<any[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [tab, setTab] = useState<"all" | "mine">("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const realtimeRevision = useRealtimeRevision(
    "aspirations",
    "aspiration_categories",
    "aspiration_attachments",
    "aspiration_responses"
  );

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) setUserId(user.id);

      const { data } = await supabase
        .from("aspirations")
        .select(
          "*, aspiration_categories(name), aspiration_attachments(file_url), aspiration_responses(id, message, created_at)"
        )
        .order("created_at", { ascending: false });

      if (data) setAspirations(data);
      setLoading(false);
    };
    load();
  }, [realtimeRevision]);

  const filtered = aspirations.filter((a) => {
    const matchTab = tab === "all" || a.user_id === userId;
    const matchSearch =
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.location_text.toLowerCase().includes(search.toLowerCase());
    return matchTab && matchSearch;
  });

  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC]">
      {/* Navy Header */}
      <div className="relative isolate overflow-hidden rounded-b-[24px] bg-[#122E53] px-4 pb-5 pt-4 text-white">
        <HeaderArtwork variant="route" compact className="right-4 top-2" />
        <div className="relative z-10">
        <div className="flex items-center gap-2.5 mb-3">
          <Link
            href="/"
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <h1 className="text-base font-bold flex-1 text-center pr-8">
            Aspirasi Warga
          </h1>
          </div>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari aspirasi atau laporan..."
            className="w-full pl-9 pr-3.5 py-2 text-xs text-slate-900 bg-white rounded-full focus:outline-none"
          />
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col gap-3">
        {/* 2 Pill Tabs (Matches Reference Image 4) */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setTab("all")}
            className={`py-2 text-xs font-bold rounded-full border transition-colors ${
              tab === "all"
                ? "bg-[#122E53] text-white border-[#122E53]"
                : "bg-white text-slate-700 border-slate-300"
            }`}
          >
            Semua Aspirasi
          </button>
          <button
            onClick={() => setTab("mine")}
            className={`py-2 text-xs font-bold rounded-full border transition-colors ${
              tab === "mine"
                ? "bg-[#122E53] text-white border-[#122E53]"
                : "bg-white text-slate-700 border-slate-300"
            }`}
          >
            Riwayat Aspirasi
          </button>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-24 bg-slate-200/60 animate-pulse rounded-2xl"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-500">
            Belum ada aspirasi atau pengaduan.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item, idx) => (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs"
              >
                {item.aspiration_attachments?.[0]?.file_url ? (
                  <img
                    src={item.aspiration_attachments[0].file_url}
                    alt="Bukti"
                    className="w-full h-28 object-cover"
                  />
                ) : idx === 0 ? (
                  <img
                    src="https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800&q=80"
                    alt={item.title}
                    className="w-full h-28 object-cover"
                  />
                ) : null}

                <div className="p-3.5 space-y-2">
                  <h3 className="text-xs font-bold text-slate-900">
                    {item.title}
                  </h3>

                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${
                        item.aspiration_categories?.name === "Kebersihan"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-blue-50 text-[#122E53]"
                      }`}
                    >
                      {item.aspiration_categories?.name || "Umum"}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full capitalize ${
                        item.status === "selesai"
                          ? "bg-emerald-50 text-emerald-700"
                          : item.status === "ditolak"
                          ? "bg-red-50 text-red-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {item.status === "diproses"
                        ? "Sedang Diproses"
                        : item.status}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-600 line-clamp-2">
                    {item.description}
                  </p>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                    <span className="flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 shrink-0" />
                      {item.location_text}
                    </span>
                    <span className="shrink-0">
                      {formatDate(item.created_at)}
                    </span>
                  </div>

                  {item.aspiration_responses?.length > 0 && (
                    <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-2.5 mt-1">
                      <p className="text-[10px] font-bold text-[#122E53] flex items-center gap-1">
                        <MessageSquare className="w-3 h-3" />
                        Tanggapan Admin Desa:
                      </p>
                      <p className="text-[11px] text-slate-700 mt-0.5">
                        {item.aspiration_responses[0].message}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <Link
          href="/aspirasi/buat"
          className="w-full py-3 mt-1 bg-[#122E53] hover:bg-[#1B3D68] text-white text-xs font-bold rounded-full flex items-center justify-center gap-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Buat Pengaduan
        </Link>
      </div>
    </div>
  );
}
