"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  Store,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatRupiah } from "@/lib/utils";
import { useCartStore, useToastStore } from "@/store/cart-store";
import { useRealtimeRevision } from "@/components/RealtimeProvider";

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
  const realtimeRevision = useRealtimeRevision(
    "products",
    "product_categories",
    "seller_stores",
    "product_images"
  );

  const addItem = useCartStore((s) => s.addItem);
  const cartItems = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const rawTotalItems = useCartStore((s) => s.totalItems());
  const rawSubtotal = useCartStore((s) => s.subtotal());
  const [mounted, setMounted] = useState(false);
  const totalItems = mounted ? rawTotalItems : 0;
  const subtotal = mounted ? rawSubtotal : 0;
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
  }, [realtimeRevision]);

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
    <div className="flex min-h-full flex-col bg-[#F6F8FC]">
      <header className="sticky top-0 z-20 rounded-b-[28px] bg-[#102A4C] px-4 pb-5 pt-4 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label="Kembali ke beranda"
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/10 transition hover:bg-white/15"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-cyan-100/75">
                Marketplace warga
              </p>
              <h1 className="mt-0.5 text-lg font-extrabold tracking-tight">
                Pasar Desa
              </h1>
            </div>
          </div>
          <Link
            href="/pasar/keranjang"
            aria-label={`Buka keranjang, ${totalItems} barang`}
            className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/10 transition hover:bg-white/15"
          >
            <ShoppingCart className="h-5 w-5" />
            {totalItems > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-[19px] min-w-[19px] items-center justify-center rounded-full border-2 border-[#17436A] bg-amber-400 px-1 text-[9px] font-extrabold text-[#102A4C]">
                {totalItems}
              </span>
            )}
          </Link>
        </div>

        <p className="mt-2 text-[11px] leading-relaxed text-blue-50/80">
          Temukan produk pilihan, langsung dari usaha warga desa.
        </p>
        <div className="relative mt-4">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari produk desa..."
            aria-label="Cari produk desa"
            className="w-full rounded-2xl border border-white/70 bg-white py-3 pl-11 pr-4 text-xs text-slate-900 shadow-[0_6px_18px_rgba(10,32,55,0.12)] outline-none transition placeholder:text-slate-400 focus:border-cyan-200 focus:ring-4 focus:ring-white/15"
          />
        </div>
      </header>

      <section className="px-4 pt-4">
        <div className="relative isolate min-h-[208px] overflow-hidden rounded-[26px] border border-[#D0E4DC] bg-[#EAF4F0] px-4 py-4 shadow-[0_10px_26px_rgba(16,42,76,0.07)]">
          <div aria-hidden="true" className="absolute inset-y-0 right-0 w-[38%] bg-[#DCECE6]" />
          <div aria-hidden="true" className="absolute inset-y-0 right-[38%] w-2 bg-white/45" />
          <div className="relative z-10 max-w-[56%]">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#D7E8E2] bg-white/80 px-2.5 py-1.5 text-[8px] font-extrabold uppercase tracking-[0.14em] text-[#247C79]">
              <Store className="h-3 w-3" />
              Bangga produk desa
            </span>
            <h2 className="mt-3 text-[17px] font-extrabold leading-tight tracking-tight text-[#102A4C]">
              Dukung usaha lokal, dari rumah.
            </h2>
            <p className="mt-1.5 text-[10px] leading-relaxed text-slate-600">
              Belanja mudah, bantu ekonomi warga tumbuh.
            </p>
            <a
              href="#produk"
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#102A4C] px-3 py-2 text-[10px] font-bold text-white shadow-sm transition hover:bg-[#17436A]"
            >
              Jelajahi produk
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
          <div className="absolute right-3 top-1/2 h-[132px] w-[35%] -translate-y-1/2 overflow-hidden rounded-[22px] border-[3px] border-white bg-[#CFE3DC] shadow-lg">
            <img
              src="/images/cat-makanan.jpg"
              alt="Produk makanan lokal"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="px-4 pt-5">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-sm font-extrabold tracking-tight text-slate-900">
              Jelajahi kategori
            </h2>
            <p className="mt-0.5 text-[10px] text-slate-500">
              Pilih yang sedang kamu cari
            </p>
          </div>
          <span className="pb-0.5 text-[10px] font-semibold text-[#247C79]">
            {categories.length} kategori
          </span>
        </div>
        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
          <button
            type="button"
            aria-pressed={selectedCat === "all"}
            onClick={() => setSelectedCat("all")}
            className={`flex shrink-0 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3 text-[10px] font-bold transition ${
              selectedCat === "all"
                ? "border-[#17436A] bg-[#17436A] text-white shadow-sm"
                : "border-slate-200 bg-white text-slate-600"
            }`}
          >
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-full ${
                selectedCat === "all"
                  ? "bg-white/15"
                  : "bg-[#EAF4F2] text-[#247C79]"
              }`}
            >
              <Store className="h-4 w-4" />
            </span>
            Semua
          </button>
          {categories.slice(0, 4).map((c) => {
            const active = selectedCat === c.id;
            const imgSrc =
              CATEGORY_IMAGES[c.slug] || "/images/cat-sembako.jpg";
            return (
              <button
                type="button"
                key={c.id}
                aria-pressed={active}
                onClick={() => setSelectedCat(active ? "all" : c.id)}
                className={`flex shrink-0 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3 text-[10px] font-bold transition ${
                  active
                    ? "border-[#17436A] bg-[#17436A] text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-600 hover:border-emerald-200"
                }`}
              >
                <span className="h-8 w-8 overflow-hidden rounded-full bg-white">
                  <img
                    src={imgSrc}
                    alt={c.name}
                    className="h-full w-full object-cover transition-transform hover:scale-105"
                  />
                </span>
                <span>{c.name}</span>
                {active && <Check className="h-3 w-3" />}
              </button>
            );
          })}
        </div>
      </section>

      <section
        id="produk"
        className={`flex-1 px-4 pt-5 ${
          totalItems > 0
            ? "pb-[calc(7rem+env(safe-area-inset-bottom))]"
            : "pb-6"
        }`}
      >
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h2 className="text-sm font-extrabold tracking-tight text-slate-900">
              {selectedCat === "all"
                ? "Pilihan untukmu"
                : categories.find((category) => category.id === selectedCat)
                    ?.name ?? "Produk pilihan"}
            </h2>
            <p className="mt-0.5 text-[10px] text-slate-500">
              Produk pilihan dari toko warga
            </p>
          </div>
          {!loading && (
            <span className="rounded-full bg-[#E8F2F1] px-2.5 py-1 text-[9px] font-bold text-[#247C79]">
              {filtered.length} produk
            </span>
          )}
        </div>
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="overflow-hidden rounded-[22px] border border-slate-100 bg-white p-2 shadow-sm"
              >
                <div className="aspect-[4/3] animate-pulse rounded-2xl bg-slate-200/70" />
                <div className="mt-3 h-3 w-3/4 animate-pulse rounded-full bg-slate-200/70" />
                <div className="mt-2 h-3 w-1/2 animate-pulse rounded-full bg-slate-200/70" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-2 rounded-[24px] border border-slate-100 bg-white px-6 py-10 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF4F2] text-[#247C79]">
              <Search className="h-6 w-6" />
            </div>
            <p className="mt-3 text-xs font-bold text-slate-800">
              Produk tidak ditemukan
            </p>
            <p className="mt-1 text-[10px] text-slate-500">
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
              const quantity =
                cartItems.find((item) => item.productId === p.id)?.quantity ??
                0;
              return (
                <div
                  key={p.id}
                  className="flex flex-col overflow-hidden rounded-[22px] border border-slate-100 bg-white shadow-[0_7px_22px_rgba(15,35,60,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(15,35,60,0.1)]"
                >
                  <Link href={`/pasar/${p.id}`} className="block">
                    <div className="relative aspect-[4/3] overflow-hidden bg-[#E8F1FA]">
                      <img
                        src={img}
                        alt={p.name}
                        className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                      />
                      <span className="absolute left-2 top-2 rounded-full border border-white/60 bg-white/90 px-2 py-1 text-[8px] font-bold text-[#17436A] shadow-sm backdrop-blur">
                        Produk lokal
                      </span>
                    </div>
                  </Link>
                  <div className="flex flex-1 flex-col p-2.5">
                    <p className="flex items-center gap-1 text-[9px] font-medium text-slate-500">
                      <Store className="h-3 w-3 shrink-0 text-[#4C9690]" />
                      <span className="truncate">
                        {p.seller_stores?.name || "Toko Desa"}
                      </span>
                    </p>
                    <Link href={`/pasar/${p.id}`} className="mt-1.5 min-h-9">
                      <h3 className="line-clamp-2 text-[11px] font-bold leading-snug text-slate-900">
                        {p.name}
                      </h3>
                    </Link>
                    <div className="mt-2 flex items-baseline gap-1">
                      <p className="text-[13px] font-extrabold tracking-tight text-[#17436A]">
                        {formatRupiah(Number(p.price))}
                      </p>
                      {p.unit && (
                        <span className="truncate text-[9px] text-slate-400">
                          / {p.unit}
                        </span>
                      )}
                    </div>
                    {quantity > 0 ? (
                      <div className="mt-3 flex h-9 items-center justify-between rounded-xl bg-[#EAF2F5] p-1">
                        <button
                          type="button"
                          aria-label={`Kurangi ${p.name}`}
                          onClick={() =>
                            updateQuantity(p.id, quantity - 1)
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#17436A] shadow-sm transition hover:bg-slate-50"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span
                          aria-live="polite"
                          className="min-w-6 text-center text-xs font-extrabold text-[#17436A]"
                        >
                          {quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Tambah ${p.name}`}
                          onClick={() =>
                            updateQuantity(p.id, quantity + 1)
                          }
                          disabled={quantity >= p.stock}
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#17436A] text-white shadow-sm transition hover:bg-[#20587B] disabled:cursor-not-allowed disabled:bg-slate-300"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleAdd(p)}
                        disabled={p.stock <= 0}
                        aria-label={`${p.stock > 0 ? "Tambah" : "Stok habis"} ${p.name}${p.stock > 0 ? " ke keranjang" : ""}`}
                        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#17436A] py-2 text-[10px] font-bold text-white transition hover:bg-[#20587B] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                      >
                        {p.stock > 0 ? (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            Tambah ke keranjang
                          </>
                        ) : (
                          "Stok habis"
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {totalItems > 0 && (
        <div className="fixed inset-x-4 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-40 md:absolute">
          <Link
            href="/pasar/keranjang"
            aria-label={`Lanjutkan ke keranjang, ${totalItems} barang, subtotal ${formatRupiah(subtotal)}`}
            className="flex items-center gap-3 rounded-2xl border border-white/15 bg-[#17436A] px-3 py-3 text-white shadow-[0_12px_30px_rgba(16,42,76,0.3)] transition hover:bg-[#20587B]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
              <ShoppingCart className="h-5 w-5" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[11px] font-bold">
                {totalItems} barang di keranjang
              </span>
              <span className="mt-0.5 truncate text-[10px] text-blue-100/80">
                Subtotal {formatRupiah(subtotal)}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1 rounded-xl bg-white px-3 py-2 text-[10px] font-bold text-[#17436A]">
              Lanjutkan
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>
      )}
    </div>
  );
}
