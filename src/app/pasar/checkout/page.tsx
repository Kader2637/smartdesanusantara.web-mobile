"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Building2,
  CheckCircle2,
  Clock3,
  Copy,
  Info,
  Loader2,
  QrCode,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useCartStore, useToastStore } from "@/store/cart-store";
import { formatRupiah } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { HeaderArtwork } from "@/components/HeaderArtwork";

type PaymentMethod = "cod" | "bank_transfer" | "ewallet";

interface OrderResult {
  orderNumber: string;
  paymentMethod: PaymentMethod;
  paymentCode: string;
  amount: number;
}

const PAYMENT_METHOD_OPTIONS: {
  id: PaymentMethod;
  label: string;
  icon: LucideIcon;
  description: string;
}[] = [
  {
    id: "cod",
    label: "Bayar di tempat",
    icon: Banknote,
    description: "Bayar tunai saat pesanan diterima",
  },
  {
    id: "bank_transfer",
    label: "Transfer bank / VA",
    icon: Building2,
    description: "Kode VA demo akan ditampilkan setelah pesanan dibuat",
  },
  {
    id: "ewallet",
    label: "QRIS / dompet digital",
    icon: Wallet,
    description: "QR pembayaran tersedia setelah gateway terhubung",
  },
];

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCartStore();
  const showToast = useToastStore((s) => s.showToast);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [note, setNote] = useState("");
  const [delivery, setDelivery] = useState({
    deliveryMethod: "courier" as "pickup" | "courier",
    address: "Desa Nusantara",
    shippingCost: 5000,
  });
  const [loading, setLoading] = useState(false);
  const [orderResult, setOrderResult] = useState<OrderResult | null>(null);
  const [copiedPaymentCode, setCopiedPaymentCode] = useState(false);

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

      if (orderErr) throw orderErr;
      if (!order) throw new Error("Pesanan tidak menerima konfirmasi.");

      const codeSuffix =
        order.order_number.split("-").pop() || order.id.slice(0, 8);
      const paymentCode =
        paymentMethod === "bank_transfer"
          ? `DEMO-VA-${codeSuffix}`
          : paymentMethod === "ewallet"
          ? `DEMO-QR-${codeSuffix}`
          : `COD-${codeSuffix}`;

      const orderItemsPayload = items.map((i) => ({
        order_id: order.id,
        product_id: i.productId,
        product_name: i.name,
        product_image: i.image,
        price: i.price,
        quantity: i.quantity,
        subtotal: i.price * i.quantity,
      }));

      const { error: orderItemsError } = await supabase
        .from("order_items")
        .insert(orderItemsPayload);
      if (orderItemsError) throw orderItemsError;

      const { error: paymentError } = await supabase.from("payments").insert({
        order_id: order.id,
        payment_method: paymentMethod,
        amount: totalAmount,
        status: "pending",
        payment_code: paymentCode,
      });
      if (paymentError) throw paymentError;

      clearCart();
      setOrderResult({
        orderNumber: order.order_number,
        paymentMethod,
        paymentCode,
        amount: totalAmount,
      });
      showToast(
        paymentMethod === "cod"
          ? "Pesanan dibuat. Pembayaran dilakukan saat barang diterima."
          : "Pesanan dibuat dan menunggu pembayaran.",
        paymentMethod === "cod" ? "success" : "info"
      );
    } catch (error) {
      const detail =
        error instanceof Error
          ? error.message
          : typeof error === "object" &&
              error !== null &&
              "message" in error &&
              typeof error.message === "string"
            ? error.message
            : "Kesalahan tidak diketahui";
      showToast(`Pesanan belum dapat diproses: ${detail}`, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyPaymentCode = async () => {
    if (!orderResult) return;
    try {
      await navigator.clipboard.writeText(orderResult.paymentCode);
      setCopiedPaymentCode(true);
      window.setTimeout(() => setCopiedPaymentCode(false), 2000);
    } catch (error) {
      const detail =
        error instanceof Error ? error.message : "Clipboard tidak tersedia.";
      showToast(`Kode pembayaran gagal disalin: ${detail}`, "error");
    }
  };

  if (orderResult) {
    const isOnlinePayment = orderResult.paymentMethod !== "cod";

    return (
      <div className="flex min-h-full flex-col bg-[#F6F8FC] px-4 pb-5 pt-6">
        <div className="relative isolate overflow-hidden rounded-[26px] bg-[#102A4C] p-5 text-white">
          <HeaderArtwork variant="route" className="right-5 top-5" />
          <div className="relative z-10">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
              {isOnlinePayment ? (
                <Clock3 className="h-7 w-7" />
              ) : (
                <CheckCircle2 className="h-7 w-7" />
              )}
            </div>
            <p className="mt-4 text-[9px] font-semibold uppercase tracking-[0.18em] text-cyan-100/75">
              {isOnlinePayment ? "Menunggu pembayaran" : "Pesanan tercatat"}
            </p>
            <h1 className="mt-1 text-xl font-extrabold tracking-tight">
              {isOnlinePayment ? "Selesaikan pembayaran" : "Pesanan dibuat"}
            </h1>
            <p className="mt-2 text-[11px] leading-relaxed text-blue-50/80">
              Nomor pesanan{" "}
              <span className="font-bold text-white">
                {orderResult.orderNumber}
              </span>
            </p>
          </div>
        </div>

        {isOnlinePayment ? (
          <section className="mt-4 rounded-[24px] border border-slate-100 bg-white p-4 shadow-[0_8px_24px_rgba(15,35,60,0.06)]">
            {orderResult.paymentMethod === "bank_transfer" ? (
              <>
                <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500">
                  Kode virtual account simulasi
                </p>
                <div className="mt-2 flex items-center justify-between gap-2 rounded-2xl border border-dashed border-[#8EBDB7] bg-[#F0F8F6] px-3 py-3">
                  <code className="min-w-0 break-all text-sm font-extrabold tracking-[0.08em] text-[#17436A]">
                    {orderResult.paymentCode}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyPaymentCode}
                    className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#17436A] px-3 text-[10px] font-bold text-white"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedPaymentCode ? "Tersalin" : "Salin"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500">
                  Pembayaran QR simulasi
                </p>
                <div className="mt-3 flex flex-col items-center rounded-2xl bg-[#F6F8FC] px-4 py-5 text-center">
                  <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white text-slate-400">
                    <QrCode className="h-14 w-14" />
                  </div>
                  <p className="mt-3 text-[11px] font-bold text-slate-800">
                    QR pembayaran belum tersedia
                  </p>
                  <p className="mt-1 max-w-[240px] text-[10px] leading-relaxed text-slate-500">
                    QRIS yang bisa dipindai baru tersedia setelah payment
                    gateway dihubungkan.
                  </p>
                </div>
                <div className="mt-3 rounded-xl bg-[#F0F8F6] px-3 py-2.5">
                  <p className="text-[9px] font-semibold text-slate-500">
                    Referensi demo
                  </p>
                  <code className="mt-1 block break-all text-xs font-bold text-[#17436A]">
                    {orderResult.paymentCode}
                  </code>
                </div>
              </>
            )}
            <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-3">
              <p className="text-[10px] font-extrabold text-amber-900">
                Mode demo — belum terhubung ke bank atau QRIS
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-amber-800">
                Kode ini hanya referensi uji coba, bukan nomor rekening dan
                tidak dapat digunakan untuk membayar. Status pesanan tetap
                menunggu pembayaran.
              </p>
            </div>
          </section>
        ) : (
          <section className="mt-4 rounded-[24px] border border-slate-100 bg-white p-4 shadow-[0_8px_24px_rgba(15,35,60,0.06)]">
            <p className="text-xs font-bold text-slate-900">
              Pembayaran di tempat
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              Siapkan pembayaran tunai sebesar {formatRupiah(orderResult.amount)}
              saat pesanan diterima.
            </p>
          </section>
        )}

        <section className="mt-4 rounded-[24px] border border-slate-100 bg-white p-4 shadow-[0_8px_24px_rgba(15,35,60,0.05)]">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>Status pembayaran</span>
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[9px] font-bold text-amber-700">
              {isOnlinePayment ? "Menunggu pembayaran" : "Bayar di tempat"}
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between border-t border-slate-100 pt-3">
            <span className="text-xs font-bold text-slate-700">Total pesanan</span>
            <span className="text-lg font-extrabold text-[#17436A]">
              {formatRupiah(orderResult.amount)}
            </span>
          </div>
        </section>

        <div className="mt-auto space-y-2 pt-5">
          <Link
            href="/profil/pesanan"
            className="flex w-full items-center justify-between rounded-2xl bg-[#17436A] px-4 py-3.5 text-xs font-bold text-white shadow-lg shadow-blue-950/15"
          >
            Lihat status pesanan
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/pasar"
            className="block w-full rounded-2xl border border-slate-200 bg-white py-3 text-center text-xs font-bold text-slate-700"
          >
            Kembali ke Pasar Desa
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-full flex-col bg-[#F6F8FC]">
      <header className="sticky top-0 z-20 isolate overflow-hidden rounded-b-[26px] bg-[#102A4C] px-4 py-4 text-white">
        <HeaderArtwork variant="bars" className="right-5 top-4" />
        <div className="relative z-10">
        <div className="flex items-center gap-3">
        <Link
          href="/pasar/keranjang"
          aria-label="Kembali ke keranjang"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-white transition hover:bg-white/15"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="min-w-0">
          <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-cyan-100/75">
            Langkah terakhir
          </p>
          <h1 className="mt-0.5 text-xl font-extrabold tracking-tight">
            Pembayaran
          </h1>
          <p className="mt-1 text-[10px] text-blue-50/80">
            Pilih metode yang paling nyaman untukmu
          </p>
        </div>
        </div>
        </div>
      </header>

      <div className="flex-1 space-y-4 px-4 pb-5 pt-4">
        <section className="rounded-[22px] border border-slate-100 bg-white p-4 shadow-[0_7px_22px_rgba(15,35,60,0.05)]">
          <div className="mb-3">
            <h2 className="text-sm font-extrabold text-slate-900">
              Metode pembayaran
            </h2>
            <p className="mt-0.5 text-[10px] text-slate-500">
              Kode pembayaran akan ditampilkan setelah pesanan dibuat
            </p>
          </div>
          <div className="space-y-2">
            {PAYMENT_METHOD_OPTIONS.map((method) => {
            const Icon = method.icon;
            const active = paymentMethod === method.id;
            return (
              <label
                key={method.id}
                className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3 transition ${
                  active
                    ? "border-[#4C9690] bg-[#F0F8F6] shadow-sm"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  checked={active}
                  onChange={() => setPaymentMethod(method.id)}
                  className="accent-[#247C79]"
                />
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#247C79] shadow-sm">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-bold text-slate-900">
                    {method.label}
                  </span>
                  <span className="mt-0.5 block text-[9px] leading-relaxed text-slate-500">
                    {method.description}
                  </span>
                </span>
                <span
                  className={`h-4 w-4 shrink-0 rounded-full border ${
                    active
                      ? "border-[5px] border-[#247C79] bg-white"
                      : "border-slate-300 bg-white"
                  }`}
                />
              </label>
            );
            })}
          </div>
        </section>

        {paymentMethod !== "cod" && (
          <div className="flex gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <p className="text-[10px] leading-relaxed text-amber-900">
              Mode demo: pesanan akan menunggu pembayaran. Nomor VA/QR yang
              ditampilkan hanya referensi simulasi dan belum dapat digunakan
              untuk membayar.
            </p>
          </div>
        )}

        <section className="rounded-[22px] border border-slate-100 bg-white p-4 shadow-[0_7px_22px_rgba(15,35,60,0.05)]">
          <h2 className="mb-3 text-sm font-extrabold text-slate-900">
            Ringkasan pesanan
          </h2>
          <div className="space-y-2.5 text-[11px]">
            <div className="flex justify-between text-slate-500">
              <span>
                Barang (
                {items.reduce((count, item) => count + item.quantity, 0)})
              </span>
              <span className="font-semibold text-slate-800">
                {formatRupiah(subtotal())}
              </span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Pengiriman</span>
              <span className="font-semibold text-slate-800">
                {delivery.shippingCost === 0
                  ? "Gratis"
                  : formatRupiah(delivery.shippingCost)}
              </span>
            </div>
            <div className="flex items-end justify-between border-t border-dashed border-slate-200 pt-3">
              <span className="font-bold text-slate-700">Total pembayaran</span>
              <span className="text-lg font-extrabold text-[#17436A]">
                {formatRupiah(totalAmount)}
              </span>
            </div>
          </div>
        </section>

        <section className="rounded-[22px] border border-slate-100 bg-white p-4 shadow-[0_7px_22px_rgba(15,35,60,0.04)]">
          <label className="mb-2 block text-[11px] font-bold text-slate-800">
            Catatan untuk penjual
          </label>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan opsional untuk penjual atau kurir..."
            className="w-full resize-none rounded-xl border border-slate-200 bg-[#F6F8FC] px-3 py-2.5 text-[10px] leading-relaxed outline-none transition focus:border-[#4C9690] focus:ring-2 focus:ring-emerald-100"
          />
        </section>

        <div className="sticky bottom-0 -mx-4 border-t border-slate-200/80 bg-[#F6F8FC]/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
          <button
            onClick={handleConfirmOrder}
            disabled={loading || items.length === 0}
            className="flex w-full items-center justify-between rounded-2xl bg-[#17436A] px-4 py-3.5 text-left text-white shadow-lg shadow-blue-950/15 transition hover:bg-[#20587B] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>
              <span className="block text-xs font-bold">
                {loading ? "Memproses pesanan..." : "Buat pesanan"}
              </span>
              <span className="mt-0.5 block text-[9px] text-blue-100/80">
                {formatRupiah(totalAmount)}
              </span>
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowRight className="h-4 w-4" />
              )}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
