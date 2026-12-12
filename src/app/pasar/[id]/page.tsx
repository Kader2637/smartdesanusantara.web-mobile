"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Star,
  Minus,
  Plus,
  ShoppingCart,
  Store,
  Send,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDate, formatRupiah } from "@/lib/utils";
import { useCartStore, useToastStore } from "@/store/cart-store";
import { useRealtimeRevision } from "@/components/RealtimeProvider";

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const addItem = useCartStore((s) => s.addItem);
  const showToast = useToastStore((s) => s.showToast);
  const realtimeRevision = useRealtimeRevision(
    "products",
    "seller_stores",
    "product_categories",
    "product_images",
    "product_reviews",
    "profiles"
  );

  const loadProduct = async () => {
    const supabase = createClient();
    const [prodRes, revRes] = await Promise.all([
      supabase
        .from("products")
        .select(
          "*, seller_stores(id, name, address), product_categories(name), product_images(image_url, is_primary)"
        )
        .eq("id", id)
        .single(),
      supabase
        .from("product_reviews")
        .select("id, rating, comment, created_at, profiles(full_name)")
        .eq("product_id", id)
        .order("created_at", { ascending: false }),
    ]);
    if (prodRes.data) setProduct(prodRes.data);
    if (revRes.data) setReviews(revRes.data);
    setLoading(false);
  };

  useEffect(() => {
    loadProduct();
  }, [id, realtimeRevision]);

  const handleAddToCart = () => {
    if (!product) return;
    const img =
      product.product_images?.find((i: any) => i.is_primary)?.image_url ||
      product.product_images?.[0]?.image_url ||
      "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80";
    addItem(
      {
        productId: product.id,
        storeId: product.store_id,
        storeName: product.seller_stores?.name || "Toko Desa",
        name: product.name,
        price: Number(product.price),
        image: img,
        unit: product.unit,
        stock: product.stock,
      },
      qty
    );
    showToast(`${qty}x ${product.name} masuk keranjang`, "success");
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    setSubmittingReview(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      showToast("Silakan login untuk memberi ulasan", "error");
      setSubmittingReview(false);
      return;
    }

    const { error } = await supabase.from("product_reviews").insert({
      product_id: id,
      user_id: user.id,
      rating: ratingInput,
      comment: commentInput.trim(),
    });

    setSubmittingReview(false);
    if (error) {
      showToast("Gagal mengirim ulasan", "error");
      return;
    }
    setCommentInput("");
    showToast("Ulasan berhasil dikirim!", "success");
    loadProduct();
  };

  if (loading) {
    return (
      <div className="p-5 space-y-4">
        <div className="h-64 bg-slate-200 animate-pulse rounded-2xl" />
        <div className="h-6 w-2/3 bg-slate-200 animate-pulse rounded" />
        <div className="h-20 bg-slate-200 animate-pulse rounded-xl" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="p-6 text-center">
        <p className="text-sm font-semibold text-slate-700">
          Produk tidak ditemukan
        </p>
        <Link href="/pasar" className="text-xs text-[#122E53] underline mt-2 inline-block">
          Kembali ke Pasar Desa
        </Link>
      </div>
    );
  }

  const mainImage =
    product.product_images?.find((i: any) => i.is_primary)?.image_url ||
    product.product_images?.[0]?.image_url ||
    "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&q=80";

  return (
    <div className="flex min-h-full flex-col bg-[#F6F8FC]">
      <div className="relative h-[348px] shrink-0 overflow-hidden bg-gradient-to-br from-[#DCEAF7] to-[#B7D5E5]">
        <img
          src={mainImage}
          alt={product.name}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#102A4C]/65 via-transparent to-[#102A4C]/20" />
        <Link
          aria-label="Kembali ke Pasar Desa"
          href="/pasar"
          className="absolute left-4 top-[calc(env(safe-area-inset-top)+0.75rem)] flex h-10 w-10 items-center justify-center rounded-2xl border border-white/40 bg-white/85 text-[#17436A] shadow-lg backdrop-blur transition hover:bg-white md:top-16"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="absolute bottom-8 left-4 right-4 flex items-end justify-between gap-3">
          <span className="rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-[10px] font-bold text-white backdrop-blur">
            {product.product_categories?.name || "Produk Desa"}
          </span>
          <span className="rounded-full border border-white/25 bg-[#102A4C]/35 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur">
            {product.stock > 0 ? `Stok ${product.stock} tersedia` : "Stok habis"}
          </span>
        </div>
      </div>

      <div className="relative -mt-5 flex-1 space-y-4 rounded-t-[28px] bg-[#F6F8FC] px-4 pb-5 pt-5">
        <section className="rounded-[24px] border border-slate-100 bg-white p-4 shadow-[0_8px_24px_rgba(15,35,60,0.06)]">
          <p className="flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#4C9690]">
            <Store className="h-3.5 w-3.5" />
            Produk pilihan warga
          </p>
          <h1 className="mt-1.5 text-lg font-extrabold leading-tight tracking-tight text-slate-900">
            {product.name}
          </h1>
          <div className="mt-3 flex items-end justify-between gap-3">
            <p className="text-xl font-extrabold tracking-tight text-[#17436A]">
              {formatRupiah(Number(product.price))}
              <span className="ml-1 text-[10px] font-medium text-slate-500">
                / {product.unit}
              </span>
            </p>
            <div className="flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1.5 text-[9px] font-bold text-amber-700">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {Number(product.rating_avg || 0).toFixed(1)}
              <span className="font-medium text-amber-700/70">
                ({reviews.length})
              </span>
            </div>
          </div>
        </section>

        <section className="flex items-center gap-3 rounded-[22px] border border-slate-100 bg-white p-3.5 shadow-[0_7px_20px_rgba(15,35,60,0.04)]">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#17436A] to-[#247C79] text-white shadow-sm">
            <Store className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400">
              Dijual oleh
            </p>
            <p className="mt-0.5 truncate text-xs font-bold text-slate-900">
              {product.seller_stores?.name || "Toko Desa"}
            </p>
            <p className="mt-0.5 truncate text-[10px] text-slate-500">
              {product.seller_stores?.address || "Desa Nusantara"}
            </p>
          </div>
        </section>

        <section className="rounded-[22px] border border-slate-100 bg-white p-4 shadow-[0_7px_20px_rgba(15,35,60,0.04)]">
          <h2 className="text-xs font-extrabold text-slate-900">
            Tentang produk
          </h2>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
            {product.description ||
              "Produk berkualitas asli UMKM Desa Nusantara."}
          </p>
        </section>

        <section className="space-y-3 rounded-[22px] border border-slate-100 bg-white p-4 shadow-[0_7px_20px_rgba(15,35,60,0.04)]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xs font-extrabold text-slate-900">
                Ulasan pembeli
              </h2>
              <p className="mt-0.5 text-[10px] text-slate-500">
                {reviews.length} ulasan untuk produk ini
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-[9px] font-bold text-amber-700">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {Number(product.rating_avg || 0).toFixed(1)}
            </div>
          </div>

          <form
            onSubmit={handleSubmitReview}
            className="space-y-2 rounded-2xl bg-[#F6F8FC] p-3"
          >
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={`Beri ${star} bintang`}
                  onClick={() => setRatingInput(star)}
                >
                  <Star
                    className={`w-4 h-4 ${
                      star <= ratingInput
                        ? "text-amber-400 fill-amber-400"
                        : "text-slate-300"
                    }`}
                  />
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Tulis ulasan Anda..."
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[10px] outline-none transition focus:border-[#4C9690] focus:ring-2 focus:ring-emerald-100"
              />
              <button
                type="submit"
                disabled={submittingReview}
                aria-label="Kirim ulasan"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#17436A] text-white transition hover:bg-[#20587B] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>

          {reviews.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 px-3 py-4 text-center text-[10px] text-slate-500">
              Belum ada ulasan. Jadilah yang pertama memberi ulasan.
            </p>
          ) : (
            reviews.map((r) => (
              <div
                key={r.id}
                className="border-b border-slate-100 pb-3 last:border-0 last:pb-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[11px] font-bold text-slate-800">
                    {r.profiles?.full_name || "Warga"}
                  </span>
                  <span className="shrink-0 text-[9px] text-slate-400">
                    {formatDate(r.created_at)}
                  </span>
                </div>
                <div className="my-1 flex items-center gap-0.5">
                  {Array.from({ length: r.rating }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="h-3 w-3 fill-amber-400 text-amber-400"
                    />
                  ))}
                </div>
                <p className="text-[10px] leading-relaxed text-slate-600">
                  {r.comment}
                </p>
              </div>
            ))
          )}
        </section>
      </div>

      <div className="sticky bottom-0 z-30 flex items-center gap-2 border-t border-slate-200 bg-white/95 px-3 py-3 backdrop-blur">
        <Link
          href="/pasar/keranjang"
          aria-label="Buka keranjang"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-[#17436A]"
        >
          <ShoppingCart className="h-4 w-4" />
        </Link>
        <div className="flex h-10 shrink-0 items-center gap-1 rounded-xl bg-[#EAF2F5] p-1">
          <button
            type="button"
            aria-label="Kurangi jumlah"
            onClick={() => setQty(Math.max(1, qty - 1))}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#17436A] shadow-sm"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-5 text-center text-xs font-bold text-[#17436A]">
            {qty}
          </span>
          <button
            type="button"
            aria-label="Tambah jumlah"
            disabled={qty >= product.stock}
            onClick={() => setQty(Math.min(product.stock, qty + 1))}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#17436A] text-white shadow-sm disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
        <button
          onClick={handleAddToCart}
          disabled={product.stock <= 0}
          className="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#17436A] px-2 py-3 text-[10px] font-bold text-white shadow-sm transition hover:bg-[#20587B] disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          <Plus className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">
            Tambah · {formatRupiah(Number(product.price) * qty)}
          </span>
        </button>
      </div>
    </div>
  );
}
