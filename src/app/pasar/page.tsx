"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, ShoppingCart, Plus, Store } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatRupiah } from "@/lib/utils";
import { useCartStore, useToastStore } from "@/store/cart-store";

interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  unit: string;
  category_id: string | null;
  store_id: string;
  seller_stores: { name: string } | null;
  product_images: { image_url: string; is_primary: boolean }[];
}

interface Category {
  id: string;
  name: string;
  slug: string;
}

const CATEGORY_IMAGES: Record<string, string> = {
  sembako: "/images/cat-sembako.jpg",
  "sayur-buah":
    "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&q=80",
  "makanan-ringan": "/images/cat-makanan.jpg",
  kerajinan:
    "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=400&q=80",
};

export default function PasarDesaPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const addItem = useCartStore((s) => s.addItem);
  const rawTotalItems = useCartStore((s) => s.totalItems());
  const [mounted, setMounted] = useState(false);
  const totalItems = mounted ? rawTotalItems : 0;
  const showToast = useToastStore((s) => s.showToast);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const loadData = async () => {
      const supabase = createClient();
      const [catRes, prodRes] = await Promise.all([
        supabase
          .from("product_categories")
          .select("id, name, slug")
          .eq("is_active", true)
          .order("name"),
        supabase
          .from("products")
          .select(
            "id, name, price, stock, unit, category_id, store_id, seller_stores(name), product_images(image_url, is_primary)"
          )
          .eq("status", "active")
          .is("deleted_at", null)
          .order("created_at", { ascending: false }),
      ]);
      if (catRes.data) setCategories(catRes.data);
      if (prodRes.data) setProducts(prodRes.data as unknown as Product[]);
      setLoading(false);
    };
    loadData();
  }, []);

  const filtered = products.filter((p) => {
    const matchCat = selectedCat === "all" || p.category_id === selectedCat;
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const handleAdd = (p: Product) => {
    const img =
      p.product_images?.find((i) => i.is_primary)?.image_url ||
      p.product_images?.[0]?.image_url ||
      "/images/cat-sembako.jpg";
    addItem({
      productId: p.id,
      storeId: p.store_id,
      storeName: p.seller_stores?.name || "Toko Desa",
      name: p.name,
      price: Number(p.price),
      image: img,
      unit: p.unit,
      stock: p.stock,
    });
    showToast(`${p.name} ditambahkan ke keranjang`, "success");
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC]">
      {/* Navy Header */}
      <div className="bg-[#122E53] text-white px-4 pt-4 pb-5 sticky top-0 z-20">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <h1 className="text-base font-bold">Pasar Desa</h1>
          </div>
          <Link
            href="/pasar/keranjang"
            className="relative w-9 h-9 rounded-full bg-white/15 flex items-center justify-center"
          >
            <ShoppingCart className="w-4 h-4" />
            {totalItems > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
                {totalItems}
              </span>
            )}
          </Link>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari produk desa..."
            className="w-full pl-9 pr-3.5 py-2 text-xs text-slate-900 bg-white rounded-full focus:outline-none"
          />
        </div>
      </div>

      {/* Promo Banner (Matches Image 6) */}
      <div className="px-4 pt-3">
        <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-[#122E53] to-[#2563EB] p-3.5 text-white flex items-center justify-between shadow-sm">
          <div className="z-10 max-w-[65%]">
            <p className="text-xs font-bold leading-snug">
              Pasar Desa - Dukung Usaha Warga!
            </p>
            <span className="inline-block mt-2 px-3 py-1 bg-[#F59E0B] text-white text-[10px] font-bold rounded-full">
              Pesan Segera
            </span>
          </div>
          <img
            src="/images/success-order.jpg"
            alt="Pasar Desa"
            className="w-20 h-16 rounded-xl object-cover shadow-sm bg-white"
          />
        </div>
      </div>

      {/* 4 Circular Category Icons (Matches Image 6) */}
      <div className="px-4 pt-4 pb-1">
        <div className="grid grid-cols-4 gap-2.5">
          {categories.slice(0, 4).map((c) => {
            const active = selectedCat === c.id;
            const imgSrc =
              CATEGORY_IMAGES[c.slug] || "/images/cat-sembako.jpg";
            return (
              <button
                key={c.id}
                onClick={() => setSelectedCat(active ? "all" : c.id)}
                className="flex flex-col items-center gap-1.5 text-center group"
              >
                <div
                  className={`w-14 h-14 rounded-full overflow-hidden border-2 transition-all bg-white shadow-2xs ${active
                    ? "border-[#122E53] ring-2 ring-[#122E53]/25"
                    : "border-white"
                    }`}
                >
                  <img
                    src={imgSrc}
                    alt={c.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
                <span
                  className={`text-[10px] leading-tight line-clamp-2 ${active
                    ? "font-bold text-[#122E53]"
                    : "font-medium text-slate-700"
                    }`}
                >
                  {c.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Products Grid */}
      <div className="p-4 flex-1">
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-52 bg-slate-200/60 rounded-2xl animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center mt-2">
            <Store className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-700">
              Produk tidak ditemukan
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Coba kata kunci atau kategori lain.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filtered.map((p) => {
              const img =
                p.product_images?.find((i) => i.is_primary)?.image_url ||
                p.product_images?.[0]?.image_url ||
                "/images/cat-sembako.jpg";
              return (
                <div
                  key={p.id}
                  className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs flex flex-col"
                >
                  <Link href={`/pasar/${p.id}`} className="block">
                    <div className="aspect-square bg-[#E8F1FA] overflow-hidden">
                      <img
                        src={img}
                        alt={p.name}
                        className="w-full h-full object-cover hover:scale-105 transition-transform"
                      />
                    </div>
                  </Link>
                  <div className="p-2.5 flex-1 flex flex-col justify-between">
                    <div>
                      <Link href={`/pasar/${p.id}`}>
                        <h3 className="text-xs font-semibold text-slate-900 line-clamp-2 leading-snug">
                          {p.name}
                        </h3>
                      </Link>
                      <p className="text-xs font-bold text-[#122E53] mt-1">
                        {formatRupiah(Number(p.price))}
                      </p>
                    </div>
                    <button
                      onClick={() => handleAdd(p)}
                      disabled={p.stock <= 0}
                      className="mt-2.5 w-full py-1.5 bg-[#122E53] hover:bg-[#1B3D68] disabled:bg-slate-300 text-white text-[11px] font-semibold rounded-full flex items-center justify-center gap-1 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {p.stock > 0 ? "Keranjang" : "Habis"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Sticky Cart Bar above BottomNav */}
      {totalItems > 0 && (
        <div className="sticky bottom-2 z-20 px-4 pb-2 pointer-events-none">
          <Link
            href="/pasar/keranjang"
            className="pointer-events-auto w-full py-3 px-4 bg-[#122E53] hover:bg-[#1B3D68] text-white rounded-2xl flex items-center justify-between text-xs font-bold shadow-[0_8px_24px_rgba(18,46,83,0.35)] border border-white/15"
          >
            <span className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4" />
              Keranjang Anda ({totalItems} Item)
            </span>
            <span>Lihat Keranjang →</span>
          </Link>
        </div>
      )}
    </div>
  );
}
