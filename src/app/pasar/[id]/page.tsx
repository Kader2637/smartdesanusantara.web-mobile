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
  }, [id]);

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
    <div className="flex-1 flex flex-col bg-white">
      {/* Top Image + Back Button (Matches Image 6 Phone 2) */}
      <div className="relative aspect-[4/3] bg-[#DCEAF7] flex items-center justify-center p-6">
        <img
          src={mainImage}
          alt={product.name}
          className="w-full h-full object-contain rounded-xl drop-shadow-md"
        />
        <Link
          href="/pasar"
          className="absolute top-4 left-4 w-9 h-9 rounded-full bg-white/80 backdrop-blur-xs text-[#122E53] flex items-center justify-center shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
      </div>

      {/* Product Info */}
      <div className="p-5 flex-1 space-y-4">
        <div>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[#122E53]">
            {product.product_categories?.name || "Produk Desa"}
          </span>
          <h1 className="text-lg font-bold text-slate-900 mt-1.5">
            {product.name}
          </h1>
          <p className="text-xl font-extrabold text-[#122E53] mt-1">
            {formatRupiah(Number(product.price))}
            <span className="text-xs font-normal text-slate-500">
              {" "}
              / {product.unit}
            </span>
          </p>

          <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
            <span className="flex items-center gap-1 text-amber-500 font-semibold">
              <Star className="w-3.5 h-3.5 fill-amber-400" />
              {Number(product.rating_avg || 5).toFixed(1)}
            </span>
            <span>({reviews.length || product.rating_count} ulasan)</span>
            <span>•</span>
            <span>Stok: {product.stock}</span>
          </div>
        </div>

        {/* Store */}
        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/70">
          <div className="w-9 h-9 rounded-lg bg-[#122E53] text-white flex items-center justify-center">
            <Store className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900">
              {product.seller_stores?.name}
            </p>
            <p className="text-[11px] text-slate-500">
              {product.seller_stores?.address || "Desa Nusantara"}
            </p>
          </div>
        </div>

        {/* Description */}
        <div>
          <h2 className="text-xs font-bold text-slate-900 mb-1">
            Deskripsi Produk
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {product.description || "Produk berkualitas asli UMKM Desa Nusantara."}
          </p>
        </div>

        {/* Quantity Stepper */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <span className="text-xs font-semibold text-slate-700">Jumlah</span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setQty(Math.max(1, qty - 1))}
              className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="text-sm font-bold w-6 text-center">{qty}</span>
            <button
              onClick={() => setQty(Math.min(product.stock || 1, qty + 1))}
              className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Reviews */}
        <div className="pt-3 border-t border-slate-100 space-y-3">
          <h2 className="text-xs font-bold text-slate-900">
            Ulasan Pembeli ({reviews.length})
          </h2>

          <form onSubmit={handleSubmitReview} className="space-y-2 bg-slate-50 p-3 rounded-xl">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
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
                className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="px-3 py-1.5 bg-[#122E53] text-white rounded-lg text-xs font-semibold flex items-center gap-1"
              >
                <Send className="w-3 h-3" />
              </button>
            </div>
          </form>

          {reviews.map((r) => (
            <div key={r.id} className="border-b border-slate-100 pb-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">
                  {r.profiles?.full_name || "Warga"}
                </span>
                <span className="text-[10px] text-slate-400">
                  {formatDate(r.created_at)}
                </span>
              </div>
              <div className="flex items-center gap-0.5 my-0.5">
                {Array.from({ length: r.rating }).map((_, idx) => (
                  <Star
                    key={idx}
                    className="w-3 h-3 text-amber-400 fill-amber-400"
                  />
                ))}
              </div>
              <p className="text-xs text-slate-600">{r.comment}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Sticky Action */}
      <div className="sticky bottom-0 bg-white border-t border-slate-200 px-5 py-3 flex items-center gap-3 z-20">
        <Link
          href="/pasar/keranjang"
          className="w-11 h-11 rounded-xl border border-slate-200 flex items-center justify-center text-[#122E53]"
        >
          <ShoppingCart className="w-5 h-5" />
        </Link>
        <button
          onClick={handleAddToCart}
          disabled={product.stock <= 0}
          className="flex-1 py-3 bg-[#122E53] hover:bg-[#1B3D68] disabled:bg-slate-300 text-white text-xs font-bold rounded-xl transition-colors"
        >
          Tambah ke Keranjang
        </button>
      </div>
    </div>
  );
}
