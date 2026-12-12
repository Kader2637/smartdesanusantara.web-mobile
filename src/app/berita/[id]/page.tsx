"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Share2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/utils";
import { useToastStore } from "@/store/cart-store";
import { HeaderArtwork } from "@/components/HeaderArtwork";
import { useRealtimeRevision } from "@/components/RealtimeProvider";

export default function DetailBeritaPage() {
  const { id } = useParams<{ id: string }>();
  const showToast = useToastStore((s) => s.showToast);
  const [article, setArticle] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const realtimeRevision = useRealtimeRevision(
    "news",
    "news_categories",
    "profiles"
  );

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("news")
        .select("*, news_categories(name), profiles(full_name)")
        .eq("id", id)
        .single();
      if (data) setArticle(data);
      setLoading(false);
    };
    load();
  }, [id, realtimeRevision]);

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: article?.title, url });
    } else {
      await navigator.clipboard.writeText(url);
      showToast("Tautan berita disalin!", "success");
    }
  };

  if (loading) {
    return <div className="p-5 text-xs text-slate-500">Memuat berita...</div>;
  }

  if (!article) {
    return (
      <div className="p-6 text-center text-xs text-slate-500">
        Berita tidak ditemukan.
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-white">
      {/* Navy Header (Matches Reference Image 3) */}
      <div className="relative isolate flex items-center gap-3 overflow-hidden bg-[#122E53] px-4 py-4 text-white">
        <HeaderArtwork variant="woven" compact className="right-4 top-1" />
        <div className="relative z-10 flex w-full items-center gap-3">
        <Link
          href="/berita"
          className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="text-base font-bold flex-1 text-center pr-8">
          Detail Berita
        </h1>
        </div>
      </div>

      {/* Full-bleed Hero Image */}
      <img
        src={
          article.thumbnail_url ||
          "https://images.unsplash.com/photo-1577495508048-b635879837f1?w=800&q=80"
        }
        alt={article.title}
        className="w-full h-48 object-cover bg-slate-100"
      />

      <div className="p-5 flex-1 flex flex-col justify-between space-y-5">
        <div className="space-y-3">
          <h2 className="text-base font-extrabold text-slate-900 leading-snug">
            {article.title}
          </h2>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 pb-2 border-b border-slate-100">
            <span>{formatDate(article.published_at || article.created_at)}</span>
            <span className="font-semibold text-[#122E53]">
              {article.news_categories?.name || "Kabar Desa"}
            </span>
            <span>{article.profiles?.full_name || "Pemerintah Desa"}</span>
          </div>

          <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
            {article.content}
          </div>
        </div>

        <button
          onClick={handleShare}
          className="w-full py-3 bg-[#122E53] hover:bg-[#1B3D68] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 shadow-sm"
        >
          <Share2 className="w-4 h-4" />
          Bagikan
        </button>
      </div>
    </div>
  );
}
