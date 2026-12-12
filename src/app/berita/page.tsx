"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, Newspaper } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/utils";
import { HeaderArtwork } from "@/components/HeaderArtwork";
import { useRealtimeRevision } from "@/components/RealtimeProvider";

export default function KabarDesaPage() {
  const [news, setNews] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCat, setSelectedCat] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const realtimeRevision = useRealtimeRevision("news", "news_categories");

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const [catRes, newsRes] = await Promise.all([
        supabase.from("news_categories").select("*").order("name"),
        supabase
          .from("news")
          .select("*, news_categories(name)")
          .eq("status", "published")
          .is("deleted_at", null)
          .order("published_at", { ascending: false }),
      ]);
      if (catRes.data) setCategories(catRes.data);
      if (newsRes.data) setNews(newsRes.data);
      setLoading(false);
    };
    load();
  }, [realtimeRevision]);

  const filtered = news.filter((n) => {
    const matchCat = selectedCat === "all" || n.category_id === selectedCat;
    const matchSearch = n.title.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC]">
      <div className="relative isolate overflow-hidden rounded-b-[24px] bg-[#122E53] px-4 pb-5 pt-4 text-white">
        <HeaderArtwork variant="woven" compact className="right-4 top-2" />
        <div className="relative z-10">
        <div className="flex items-center gap-2.5 mb-3">
          <Link
            href="/"
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <h1 className="text-base font-bold flex-1 text-center pr-8">
            Kabar Desa
          </h1>
          </div>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari berita atau informasi..."
            className="w-full pl-9 pr-3.5 py-2 text-xs text-slate-900 bg-white rounded-full focus:outline-none"
          />
        </div>
      </div>

      <div className="px-4 pt-3 pb-1 flex gap-2 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setSelectedCat("all")}
          className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${
            selectedCat === "all"
              ? "bg-[#122E53] text-white"
              : "bg-white border border-slate-200 text-slate-600"
          }`}
        >
          Semua
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelectedCat(c.id)}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${
              selectedCat === c.id
                ? "bg-[#122E53] text-white"
                : "bg-white border border-slate-200 text-slate-600"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* 2-Column Grid (Matches Reference Image 3) */}
      <div className="p-4 flex-1">
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-44 bg-slate-200/60 animate-pulse rounded-2xl"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center">
            <Newspaper className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs text-slate-500">Belum ada berita tersedia.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filtered.map((n) => (
              <Link
                key={n.id}
                href={`/berita/${n.id}`}
                className="bg-white border border-slate-200/80 rounded-2xl p-2.5 shadow-2xs flex flex-col hover:border-[#122E53]/40 transition-colors"
              >
                <div className="flex items-center justify-between text-[9px] mb-1.5 gap-1">
                  <span className="text-slate-400 truncate">
                    {formatDate(n.published_at || n.created_at)}
                  </span>
                  <span className="font-bold text-[#D97706] truncate">
                    {n.news_categories?.name || "Berita"}
                  </span>
                </div>
                <img
                  src={
                    n.thumbnail_url ||
                    "https://images.unsplash.com/photo-1577495508048-b635879837f1?w=400&q=80"
                  }
                  alt={n.title}
                  className="w-full h-24 object-cover rounded-xl bg-slate-100"
                />
                <h3 className="text-xs font-bold text-slate-900 line-clamp-2 mt-2 leading-snug">
                  {n.title}
                </h3>
                <p className="text-[10px] text-slate-500 line-clamp-2 mt-1 leading-snug">
                  {n.excerpt || n.content}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
