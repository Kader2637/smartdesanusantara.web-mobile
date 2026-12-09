"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Banknote,
  Building2,
  Wallet,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { useCartStore, useToastStore } from "@/store/cart-store";
import { formatRupiah } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCartStore();
  const showToast = useToastStore((s) => s.showToast);

  const [paymentMethod, setPaymentMethod] = useState<
    "cod" | "bank_transfer" | "ewallet"
  >("cod");
  const [note, setNote] = useState("");
  const [delivery, setDelivery] = useState({
    deliveryMethod: "courier" as "pickup" | "courier",
    address: "Desa Nusantara",
    shippingCost: 5000,
  });
  const [loading, setLoading] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<string | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem("checkout_delivery");
    if (raw) {
      try {
        setDelivery(JSON.parse(raw));
      } catch {
        // ignore
      }
    }
  }, []);

  const totalAmount = subtotal() + delivery.shippingCost;

  const handleConfirmOrder = async () => {
    if (items.length === 0) return;
    setLoading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        showToast("Sesi berakhir, silakan login ulang", "error");
        setLoading(false);
        return;
      }

      const storeId = items[0].storeId;
      const orderNumber = `ORD-${new Date().getFullYear()}-${Math.floor(
        100000 + Math.random() * 900000
      )}`;

      const { data: order, error: orderErr } = await supabase
        .from("orders")
        .insert({
          order_number: orderNumber,
          user_id: user.id,
          store_id: storeId,
          shipping_address_snapshot: { address: delivery.address },
          delivery_method: delivery.deliveryMethod,
          shipping_cost: delivery.shippingCost,
          subtotal: subtotal(),
          total_amount: totalAmount,
          payment_method: paymentMethod,
          payment_status: "unpaid",
          order_status: "pending",
          buyer_note: note.trim() || null,
        })
        .select("id, order_number")
        .single();

      if (orderErr || !order) {
        showToast(orderErr?.message || "Gagal membuat pesanan", "error");
        setLoading(false);
        return;
      }

      const orderItemsPayload = items.map((i) => ({
        order_id: order.id,
        product_id: i.productId,
        product_name: i.name,
        product_image: i.image,
        price: i.price,
        quantity: i.quantity,
        subtotal: i.price * i.quantity,
      }));

      await supabase.from("order_items").insert(orderItemsPayload);
      await supabase.from("payments").insert({
        order_id: order.id,
        payment_method: paymentMethod,
        amount: totalAmount,
        status: "pending",
        payment_code:
          paymentMethod === "bank_transfer"
            ? "VA-880812345678"
            : paymentMethod === "ewallet"
            ? "QRIS-DESA-01"
            : "COD",
      });

      clearCart();
      setOrderSuccess(order.order_number);
      showToast("Pesanan berhasil dibuat!", "success");
    } catch {
      showToast("Terjadi kesalahan sistem", "error");
    } finally {
      setLoading(false);
    }
  };

  if (orderSuccess) {
    return (
      <div className="flex-1 flex flex-col bg-white p-6 items-center justify-center text-center">
        <div className="w-44 h-44 rounded-2xl overflow-hidden mb-4 flex items-center justify-center">
          <img
            src="/images/success-order.jpg"
            alt="Pesanan Berhasil"
            className="w-full h-full object-contain"
          />
        </div>
        <h1 className="text-lg font-bold text-slate-900">
          Pesanan Berhasil Dibuat!
        </h1>
        <p className="text-xs font-semibold text-[#122E53] mt-1">
          No. Pesanan: {orderSuccess}
        </p>
        <p className="text-xs text-slate-500 mt-2 leading-relaxed max-w-[280px]">
          Pesanan Anda sedang diproses oleh penjual dan kurir desa akan segera
          mengantarkannya. Anda dapat memantau status di menu Riwayat Belanja.
        </p>

        <div className="w-full space-y-2.5 mt-8">
          <Link
            href="/profil/pesanan"
            className="block w-full py-3 bg-[#122E53] text-white text-xs font-bold rounded-xl"
          >
            Pantau Status Pesanan
          </Link>
          <Link
            href="/"
            className="block w-full py-3 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC]">
      <div className="bg-white text-slate-900 border-b border-slate-200 px-4 py-3.5 flex items-center gap-3">
        <Link
          href="/pasar/keranjang"
          className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-[#122E53]"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="text-base font-bold">Metode Pembayaran</h1>
      </div>

      <div className="flex-1 p-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
          {[
            {
              id: "cod",
              label: "Bayar di Tempat (COD)",
              icon: Banknote,
              desc: "Bayar tunai saat barang diterima",
            },
            {
              id: "bank_transfer",
              label: "Transfer Bank / VA",
              icon: Building2,
              desc: "BRI / BNI / Mandiri Virtual Account",
            },
            {
              id: "ewallet",
              label: "Dompet Digital",
              icon: Wallet,
              desc: "QRIS / GoPay / OVO / DANA",
            },
          ].map((m) => {
            const Icon = m.icon;
            const active = paymentMethod === m.id;
            return (
              <label
                key={m.id}
                onClick={() => setPaymentMethod(m.id as any)}
                className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer ${
                  active
                    ? "border-[#122E53] bg-blue-50/40"
                    : "border-slate-200"
                }`}
              >
                <input
                  type="radio"
                  checked={active}
                  onChange={() => setPaymentMethod(m.id as any)}
                  className="accent-[#122E53]"
                />
                <Icon className="w-4 h-4 text-[#122E53]" />
                <div>
                  <p className="text-xs font-bold text-slate-900">{m.label}</p>
                  <p className="text-[10px] text-slate-500">{m.desc}</p>
                </div>
              </label>
            );
          })}
        </div>

        {/* Summary */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
          <h2 className="font-bold text-slate-900 mb-1">Ringkasan Pemesanan</h2>
          <div className="flex justify-between text-slate-600">
            <span>Item ({items.length})</span>
            <span className="font-semibold text-slate-900">
              {formatRupiah(subtotal())}
            </span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Pengiriman</span>
            <span className="font-semibold text-slate-900">
              {formatRupiah(delivery.shippingCost)}
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t border-slate-100 text-sm font-bold text-[#122E53]">
            <span>Total</span>
            <span>{formatRupiah(totalAmount)}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <label className="block text-xs font-bold text-slate-900 mb-1.5">
            Catatan untuk penjual
          </label>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan opsional untuk penjual atau kurir..."
            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:border-[#122E53]"
          />
        </div>

        <button
          onClick={handleConfirmOrder}
          disabled={loading || items.length === 0}
          className="w-full py-3.5 bg-[#122E53] hover:bg-[#1B3D68] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          Konfirmasi & Pesan Sekarang
        </button>
      </div>
    </div>
  );
}
