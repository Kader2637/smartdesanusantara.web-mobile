"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CreditCard,
  MapPin,
  Minus,
  PackageCheck,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
} from "lucide-react";
import { useCartStore } from "@/store/cart-store";
import { formatRupiah } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { HeaderArtwork } from "@/components/HeaderArtwork";

export default function KeranjangPage() {
  const router = useRouter();
  const { items, updateQuantity, removeItem, subtotal } = useCartStore();
  const [deliveryMethod, setDeliveryMethod] = useState<"pickup" | "courier">(
    "courier"
  );
  const [address, setAddress] = useState("Jl. Melati RT 03 RW 02, Desa Nusantara");

  useEffect(() => {
    const loadProfileAddress = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from("profiles")
          .select("address, rt, rw, dusun")
          .eq("id", user.id)
          .single();
        if (data?.address) {
          setAddress(
            `${data.address}${data.rt ? `, RT ${data.rt}` : ""}${
              data.rw ? `/RW ${data.rw}` : ""
            }${data.dusun ? `, Dusun ${data.dusun}` : ""}`
          );
        }
      }
    };
    loadProfileAddress();
  }, []);

  const shippingCost = deliveryMethod === "courier" && items.length > 0 ? 5000 : 0;
  const total = subtotal() + shippingCost;

  const handleContinue = () => {
    sessionStorage.setItem(
      "checkout_delivery",
      JSON.stringify({ deliveryMethod, address, shippingCost })
    );
    router.push("/pasar/checkout");
  };

  return (
    <div className="flex min-h-full flex-col bg-[#F6F8FC]">
      <header className="sticky top-0 z-20 isolate overflow-hidden rounded-b-[26px] bg-[#102A4C] px-4 pb-5 pt-4 text-white">
        <HeaderArtwork variant="steps" className="right-5 top-5" />
        <div className="relative z-10">
          <Link
            href="/pasar"
            aria-label="Kembali ke Pasar Desa"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-white transition hover:bg-white/15"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="mt-3 flex items-end justify-between">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-cyan-100/75">
                Pesananmu
              </p>
              <h1 className="mt-0.5 text-xl font-extrabold tracking-tight">
                Keranjang Belanja
              </h1>
            </div>
            {items.length > 0 && (
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-semibold text-white/90">
                {items.reduce((count, item) => count + item.quantity, 0)} barang
              </span>
            )}
          </div>
        </div>
      </header>

      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-8 py-12 text-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-[30px] bg-gradient-to-br from-[#E3F2EF] to-[#DCEAF7] text-[#247C79] shadow-inner">
            <ShoppingBag className="h-10 w-10" />
          </div>
          <p className="mt-5 text-base font-extrabold text-slate-900">
            Keranjangmu masih kosong
          </p>
          <p className="mt-2 max-w-[250px] text-xs leading-relaxed text-slate-500">
            Yuk temukan produk lokal dan dukung usaha warga desa.
          </p>
          <Link
            href="/pasar"
            className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#17436A] px-5 py-3 text-xs font-bold text-white shadow-lg shadow-blue-900/15 transition hover:bg-[#20587B]"
          >
            Jelajahi Pasar Desa
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="flex-1 space-y-5 px-4 pb-5 pt-4">
          <section>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Barang pilihanmu
                </h2>
                <p className="mt-0.5 text-[10px] text-slate-500">
                  Pastikan jumlah dan pilihan sudah sesuai
                </p>
              </div>
              <PackageCheck className="h-5 w-5 text-[#4C9690]" />
            </div>
            {items.map((item) => (
              <div
                key={item.productId}
                className="mb-3 overflow-hidden rounded-[22px] border border-slate-100 bg-white p-3 shadow-[0_7px_22px_rgba(15,35,60,0.06)]"
              >
                <div className="flex gap-3">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-[88px] w-[88px] shrink-0 rounded-2xl bg-slate-100 object-cover"
                  />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1 text-[9px] font-medium text-slate-500">
                          <Store className="h-3 w-3 text-[#4C9690]" />
                          <span className="truncate">{item.storeName}</span>
                        </p>
                        <h3 className="mt-1 line-clamp-2 text-xs font-bold leading-snug text-slate-900">
                          {item.name}
                        </h3>
                      </div>
                    <button
                      type="button"
                      aria-label={`Hapus ${item.name} dari keranjang`}
                      onClick={() => removeItem(item.productId)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                    <div className="mt-auto flex items-end justify-between gap-2">
                      <div>
                        <p className="text-[9px] text-slate-500">
                          {formatRupiah(item.price)} / {item.unit}
                        </p>
                        <p className="mt-0.5 text-sm font-extrabold tracking-tight text-[#17436A]">
                          {formatRupiah(item.price * item.quantity)}
                        </p>
                      </div>
                      <div className="flex h-8 items-center gap-1 rounded-xl bg-[#EAF2F5] p-1">
                        <button
                          type="button"
                          aria-label={`Kurangi ${item.name}`}
                          onClick={() =>
                            updateQuantity(item.productId, item.quantity - 1)
                          }
                          className="flex h-6 w-6 items-center justify-center rounded-lg bg-white text-[#17436A] shadow-sm"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-5 text-center text-[11px] font-bold text-[#17436A]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Tambah ${item.name}`}
                          disabled={item.quantity >= item.stock}
                          onClick={() =>
                            updateQuantity(item.productId, item.quantity + 1)
                          }
                          className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#17436A] text-white shadow-sm disabled:cursor-not-allowed disabled:bg-slate-300"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </section>

          <section className="rounded-[22px] border border-slate-100 bg-white p-4 shadow-[0_7px_22px_rgba(15,35,60,0.05)]">
            <div className="mb-3">
              <h2 className="text-sm font-extrabold text-slate-900">
                Pengiriman
              </h2>
              <p className="mt-0.5 text-[10px] text-slate-500">
                Pilih cara menerima pesananmu
              </p>
            </div>
            <label
              onClick={() => setDeliveryMethod("pickup")}
              className={`mb-2 flex cursor-pointer items-center justify-between gap-3 rounded-2xl border p-3 transition ${
                deliveryMethod === "pickup"
                  ? "border-[#4C9690] bg-[#F0F8F6]"
                  : "border-slate-200 bg-white hover:bg-slate-50"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <input
                  type="radio"
                  checked={deliveryMethod === "pickup"}
                  onChange={() => setDeliveryMethod("pickup")}
                  className="accent-[#247C79]"
                />
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#247C79] shadow-sm">
                  <Store className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[11px] font-bold text-slate-800">
                    Ambil sendiri
                  </span>
                  <span className="mt-0.5 block text-[9px] text-slate-500">
                    Ambil langsung di toko
                  </span>
                </span>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[9px] font-bold text-emerald-700">
                Gratis
              </span>
            </label>

            <label
              onClick={() => setDeliveryMethod("courier")}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border p-3 transition ${
                deliveryMethod === "courier"
                  ? "border-[#4C9690] bg-[#F0F8F6]"
                  : "border-slate-200 bg-white hover:bg-slate-50"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <input
                  type="radio"
                  checked={deliveryMethod === "courier"}
                  onChange={() => setDeliveryMethod("courier")}
                  className="accent-[#247C79]"
                />
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#247C79] shadow-sm">
                  <Truck className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[11px] font-bold text-slate-800">
                    Antar ke rumah
                  </span>
                  <span className="mt-0.5 block text-[9px] text-slate-500">
                    Kurir desa
                  </span>
                </span>
              </div>
              <span className="shrink-0 text-[10px] font-bold text-[#17436A]">
                Rp 5.000
              </span>
            </label>

            {deliveryMethod === "courier" && (
              <div className="mt-3 rounded-2xl bg-[#F6F8FC] p-3">
                <label className="mb-2 flex items-center gap-1.5 text-[10px] font-bold text-slate-700">
                  <MapPin className="h-3.5 w-3.5 text-[#247C79]" />
                  Alamat pengiriman
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[11px] leading-relaxed text-slate-700 outline-none transition focus:border-[#4C9690] focus:ring-2 focus:ring-emerald-100"
                />
              </div>
            )}
          </section>

          <section className="rounded-[22px] border border-slate-100 bg-white p-4 shadow-[0_7px_22px_rgba(15,35,60,0.05)]">
            <div className="mb-3 flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-[#247C79]" />
              <h2 className="text-sm font-extrabold text-slate-900">
                Ringkasan pembayaran
              </h2>
            </div>
            <div className="space-y-2.5 text-[11px]">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal barang</span>
                <span className="font-semibold text-slate-800">
                  {formatRupiah(subtotal())}
                </span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Ongkos kirim</span>
                <span className="font-semibold text-slate-800">
                  {deliveryMethod === "pickup" ? "Gratis" : formatRupiah(shippingCost)}
                </span>
              </div>
              <div className="flex items-end justify-between border-t border-dashed border-slate-200 pt-3">
                <span className="font-bold text-slate-700">Total pembayaran</span>
                <span className="text-base font-extrabold tracking-tight text-[#17436A]">
                  {formatRupiah(total)}
                </span>
              </div>
            </div>
          </section>

          <div className="sticky bottom-0 -mx-4 border-t border-slate-200/80 bg-[#F6F8FC]/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
            <button
              onClick={handleContinue}
              className="flex w-full items-center justify-between rounded-2xl bg-[#17436A] px-4 py-3.5 text-left text-white shadow-lg shadow-blue-950/15 transition hover:bg-[#20587B]"
            >
              <span>
                <span className="block text-xs font-bold">
                  Lanjut ke pembayaran
                </span>
                <span className="mt-0.5 block text-[9px] text-blue-100/80">
                  Total {formatRupiah(total)}
                </span>
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
                <ArrowRight className="h-4 w-4" />
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
