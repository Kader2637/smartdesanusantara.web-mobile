"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Trash2,
  Minus,
  Plus,
  ShoppingBag,
  MapPin,
  ArrowRight,
} from "lucide-react";
import { useCartStore } from "@/store/cart-store";
import { formatRupiah } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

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
    <div className="flex-1 flex flex-col bg-[#F8FAFC]">
      <div className="bg-white text-slate-900 border-b border-slate-200 px-4 py-3.5 flex items-center gap-3">
        <Link
          href="/pasar"
          className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-[#122E53]"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="text-base font-bold">Keranjang Belanja</h1>
      </div>

      {items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <ShoppingBag className="w-12 h-12 text-slate-300 mb-3" />
          <p className="text-sm font-bold text-slate-800">
            Keranjang masih kosong
          </p>
          <p className="text-xs text-slate-500 mt-1 mb-5">
            Yuk dukung UMKM lokal dengan belanja di Pasar Desa.
          </p>
          <Link
            href="/pasar"
            className="px-5 py-2.5 bg-[#122E53] text-white text-xs font-semibold rounded-xl"
          >
            Jelajahi Pasar Desa
          </Link>
        </div>
      ) : (
        <div className="flex-1 p-4 space-y-4 overflow-y-auto">
          {/* Items */}
          <div className="space-y-2.5">
            {items.map((item) => (
              <div
                key={item.productId}
                className="bg-white border border-slate-200 rounded-2xl p-3 flex items-center gap-3"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-16 h-16 rounded-xl object-cover bg-slate-100 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-xs font-bold text-slate-900 truncate">
                      {item.name}
                    </h3>
                    <button
                      onClick={() => removeItem(item.productId)}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs font-bold text-[#122E53] mt-0.5">
                    {formatRupiah(item.price)}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      onClick={() =>
                        updateQuantity(item.productId, item.quantity - 1)
                      }
                      className="w-6 h-6 rounded-md border border-slate-200 flex items-center justify-center"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-bold w-5 text-center">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() =>
                        updateQuantity(item.productId, item.quantity + 1)
                      }
                      className="w-6 h-6 rounded-md border border-slate-200 flex items-center justify-center"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Delivery Method */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <h2 className="text-xs font-bold text-slate-900">
              Pilih Metode Pengiriman
            </h2>
            <label
              onClick={() => setDeliveryMethod("pickup")}
              className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer ${
                deliveryMethod === "pickup"
                  ? "border-[#122E53] bg-blue-50/40"
                  : "border-slate-200"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <input
                  type="radio"
                  checked={deliveryMethod === "pickup"}
                  onChange={() => setDeliveryMethod("pickup")}
                  className="accent-[#122E53]"
                />
                <span className="text-xs font-semibold text-slate-800">
                  Ambil Sendiri di Toko
                </span>
              </div>
              <span className="text-xs font-bold text-emerald-600">Gratis</span>
            </label>

            <label
              onClick={() => setDeliveryMethod("courier")}
              className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer ${
                deliveryMethod === "courier"
                  ? "border-[#122E53] bg-blue-50/40"
                  : "border-slate-200"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <input
                  type="radio"
                  checked={deliveryMethod === "courier"}
                  onChange={() => setDeliveryMethod("courier")}
                  className="accent-[#122E53]"
                />
                <span className="text-xs font-semibold text-slate-800">
                  Antar ke Rumah (Kurir Desa)
                </span>
              </div>
              <span className="text-xs font-bold text-[#122E53]">
                Rp 5.000
              </span>
            </label>

            {deliveryMethod === "courier" && (
              <div className="pt-1">
                <label className="text-[11px] font-semibold text-slate-600 flex items-center gap-1 mb-1">
                  <MapPin className="w-3.5 h-3.5 text-[#122E53]" />
                  Alamat Pengiriman
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:border-[#122E53]"
                />
              </div>
            )}
          </div>

          {/* Summary */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-semibold text-slate-900">
                {formatRupiah(subtotal())}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Ongkos Kirim</span>
              <span className="font-semibold text-slate-900">
                {formatRupiah(shippingCost)}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-100 text-sm font-bold text-[#122E53]">
              <span>Total Pembayaran</span>
              <span>{formatRupiah(total)}</span>
            </div>
          </div>

          <button
            onClick={handleContinue}
            className="w-full py-3 bg-[#122E53] hover:bg-[#1B3D68] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2"
          >
            Lanjut ke Pembayaran
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
