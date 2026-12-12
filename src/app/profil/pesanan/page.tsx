"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  CheckCircle2,
  Clock3,
  Package,
  PackageCheck,
  ShoppingBag,
  Store,
  Truck,
  XCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime, formatRupiah } from "@/lib/utils";
import { HeaderArtwork } from "@/components/HeaderArtwork";
import { useRealtimeRevision } from "@/components/RealtimeProvider";

interface OrderItem {
  id: string;
  product_name: string;
  product_image: string | null;
  quantity: number;
  subtotal: number;
}

interface OrderHistoryItem {
  id: string;
  order_number: string;
  created_at: string;
  order_status: string;
  payment_method: string;
  payment_status: string;
  subtotal: number;
  shipping_cost: number;
  total_amount: number;
  seller_stores: { name: string }[];
  order_items: OrderItem[];
}

const ORDER_STATUS: Record<
  string,
  { label: string; tone: string; icon: LucideIcon }
> = {
  pending: {
    label: "Menunggu diproses",
    tone: "bg-amber-50 text-amber-700 ring-amber-200",
    icon: Clock3,
  },
  confirmed: {
    label: "Dikonfirmasi",
    tone: "bg-sky-50 text-sky-700 ring-sky-200",
    icon: CheckCircle2,
  },
  processing: {
    label: "Sedang disiapkan",
    tone: "bg-indigo-50 text-indigo-700 ring-indigo-200",
    icon: Package,
  },
  shipped: {
    label: "Dalam pengiriman",
    tone: "bg-violet-50 text-violet-700 ring-violet-200",
    icon: Truck,
  },
  delivered: {
    label: "Pesanan diterima",
    tone: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    icon: PackageCheck,
  },
  completed: {
    label: "Selesai",
    tone: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    icon: CheckCircle2,
  },
  cancelled: {
    label: "Dibatalkan",
    tone: "bg-rose-50 text-rose-700 ring-rose-200",
    icon: XCircle,
  },
  rejected: {
    label: "Ditolak",
    tone: "bg-rose-50 text-rose-700 ring-rose-200",
    icon: XCircle,
  },
};

const PAYMENT_METHOD: Record<string, string> = {
  cod: "Bayar di tempat",
  bank_transfer: "Transfer bank / VA",
  ewallet: "QRIS / dompet digital",
};

export default function RiwayatPesananPage() {
  const [orders, setOrders] = useState<OrderHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const realtimeRevision = useRealtimeRevision(
    "orders",
    "order_items",
    "payments",
    "seller_stores"
  );

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setLoadError("Sesi Anda tidak ditemukan. Silakan masuk kembali.");
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("orders")
        .select(
          "id, order_number, created_at, order_status, payment_method, payment_status, subtotal, shipping_cost, total_amount, seller_stores(name), order_items(id, product_name, product_image, quantity, subtotal)"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        setLoadError("Riwayat pesanan gagal dimuat. Coba muat ulang halaman.");
      } else {
        setOrders(data ?? []);
      }
      setLoading(false);
    };

    load();
  }, [realtimeRevision]);

  const activeOrders = orders.filter(
    (order) => !["completed", "delivered", "cancelled", "rejected"].includes(order.order_status)
  ).length;
  const completedOrders = orders.filter((order) =>
    ["completed", "delivered"].includes(order.order_status)
  ).length;

  return (
    <div className="flex flex-1 flex-col bg-[#F4F7FB]">
      <header className="relative isolate overflow-hidden rounded-b-[28px] bg-[#102A4C] px-5 pb-5 pt-4 text-white">
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <Link
              href="/profil"
              aria-label="Kembali ke profil"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 transition hover:bg-white/15"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-cyan-100/75">
                Aktivitas belanja
              </p>
              <h1 className="text-lg font-extrabold tracking-tight">
                Riwayat Pesanan
              </h1>
            </div>
            <div className="relative h-[68px] w-[84px] shrink-0 overflow-hidden rounded-[18px] border border-white/10 bg-[#18385B]">
              <HeaderArtwork
                variant="orders"
                className="right-0 top-0 opacity-90"
              />
            </div>
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-blue-50/80">
            Lihat pesanan, status pembayaran, dan detail transaksi Pasar Desa.
          </p>
        </div>
      </header>

      <main className="flex-1 space-y-5 px-4 py-5">
        {!loading && !loadError && orders.length > 0 && (
          <section className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-3 rounded-[22px] border border-[#DCE5ED] bg-white p-3.5 shadow-[0_6px_18px_rgba(16,42,76,0.04)]">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3F0E7] text-[#987223]">
                  <Clock3 className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xl font-extrabold tracking-tight text-[#102A4C]">
                  {activeOrders}
                </p>
                <p className="text-[10px] font-semibold text-slate-500">
                  Pesanan aktif
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-[22px] border border-[#DCE5ED] bg-white p-3.5 shadow-[0_6px_18px_rgba(16,42,76,0.04)]">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF4F0] text-[#34806F]">
                  <CheckCircle2 className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xl font-extrabold tracking-tight text-[#102A4C]">
                  {completedOrders}
                </p>
                <p className="text-[10px] font-semibold text-slate-500">
                  Pesanan selesai
                </p>
              </div>
            </div>
          </section>
        )}

        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3 px-1">
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-[#102A4C]">
                Semua transaksi
              </h2>
              {!loading && !loadError && (
                <p className="mt-0.5 text-[10px] text-slate-500">
                  {orders.length} pesanan tercatat
                </p>
              )}
            </div>
            <Link
              href="/pasar"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#D6E1EA] bg-white px-3 py-2 text-[10px] font-bold text-[#17436A] transition hover:bg-[#F3F8FB]"
            >
              Ke Pasar
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((item) => (
                <div
                  key={item}
                  className="space-y-4 rounded-[24px] border border-[#E1E8EF] bg-white p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="space-y-2">
                      <div className="h-3 w-28 animate-pulse rounded-full bg-slate-200" />
                      <div className="h-2.5 w-36 animate-pulse rounded-full bg-slate-100" />
                    </div>
                    <div className="h-7 w-24 animate-pulse rounded-full bg-slate-100" />
                  </div>
                  <div className="h-14 animate-pulse rounded-2xl bg-slate-100" />
                  <div className="h-3 w-full animate-pulse rounded-full bg-slate-100" />
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div className="rounded-[24px] border border-amber-200 bg-[#FFFBEB] p-5 text-center">
              <p className="text-xs font-bold text-amber-900">{loadError}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-3 rounded-xl bg-amber-900 px-4 py-2 text-[10px] font-bold text-white transition hover:bg-amber-800"
              >
                Muat ulang
              </button>
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-[26px] border border-[#DCE5ED] bg-white px-5 py-8 text-center shadow-[0_6px_18px_rgba(16,42,76,0.04)]">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF4F0] text-[#247C79]">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-sm font-extrabold text-[#102A4C]">
                Belum ada pesanan
              </h3>
              <p className="mx-auto mt-1 max-w-[250px] text-[11px] leading-relaxed text-slate-500">
                Pesanan dari Pasar Desa akan muncul di sini. Yuk, temukan produk
                lokal favoritmu.
              </p>
              <Link
                href="/pasar"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#17436A] px-4 py-2.5 text-[10px] font-bold text-white transition hover:bg-[#20587B]"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Belanja di Pasar Desa
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => {
                const status = ORDER_STATUS[order.order_status] ?? {
                  label: order.order_status.replaceAll("_", " "),
                  tone: "bg-slate-100 text-slate-600 ring-slate-200",
                  icon: Package,
                };
                const StatusIcon = status.icon;
                const itemCount = order.order_items.reduce(
                  (count, item) => count + item.quantity,
                  0
                );
                const paymentPaid = order.payment_status === "paid";

                return (
                  <article
                    key={order.id}
                    className="overflow-hidden rounded-[24px] border border-[#DCE5ED] bg-white shadow-[0_8px_22px_rgba(16,42,76,0.055)]"
                  >
                    <div className="flex items-start justify-between gap-3 bg-[#F7F9FC] px-4 py-4">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold tracking-wide text-[#17436A]">
                          {order.order_number}
                        </p>
                        <p className="mt-1.5 flex items-center gap-1.5 text-[10px] text-slate-600">
                          <Store className="h-3.5 w-3.5 shrink-0 text-[#4C9690]" />
                          <span className="truncate">
                            {order.seller_stores[0]?.name || "Toko Desa"}
                          </span>
                        </p>
                        <p className="mt-1 text-[9px] text-slate-400">
                          {formatDateTime(order.created_at)}
                        </p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[9px] font-bold ring-1 ring-inset ${status.tone}`}
                      >
                        <StatusIcon className="h-3 w-3" />
                        {status.label}
                      </span>
                    </div>

                    <div className="space-y-3 px-4 py-4">
                      {order.order_items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-3 rounded-2xl bg-[#F8FAFC] p-2.5"
                        >
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[14px] border border-slate-100 bg-slate-100">
                            {item.product_image ? (
                              <img
                                src={item.product_image}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-slate-400">
                                <Package className="h-5 w-5" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-1 text-[11px] font-bold text-slate-800">
                              {item.product_name}
                            </p>
                            <p className="mt-1 text-[10px] text-slate-500">
                              {item.quantity} barang
                            </p>
                          </div>
                          <p className="shrink-0 text-[10px] font-semibold text-slate-700">
                            {formatRupiah(Number(item.subtotal))}
                          </p>
                        </div>
                      ))}
                      {order.order_items.length === 0 && (
                        <div className="flex items-center gap-2 text-[10px] text-slate-500">
                          <Package className="h-4 w-4" />
                          Rincian barang tidak tersedia
                        </div>
                      )}
                    </div>

                    <div className="border-t border-[#E8EDF2] bg-[#F8FAFC] px-4 py-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-1.5 text-[10px] text-slate-500">
                          <Banknote className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">
                            {PAYMENT_METHOD[order.payment_method] ||
                              order.payment_method.replaceAll("_", " ")}
                          </span>
                        </span>
                        <span
                          className={`shrink-0 text-[10px] font-semibold ${
                            paymentPaid ? "text-emerald-700" : "text-amber-700"
                          }`}
                        >
                          {order.payment_method === "cod"
                            ? "Bayar di tempat"
                            : paymentPaid
                            ? "Sudah dibayar"
                            : "Menunggu pembayaran"}
                        </span>
                      </div>
                      <div className="mt-3 flex items-end justify-between gap-3 border-t border-dashed border-slate-200 pt-3">
                        <span className="text-[10px] leading-relaxed text-slate-500">
                          {itemCount} barang
                          {order.shipping_cost > 0
                            ? ` · termasuk ongkir ${formatRupiah(Number(order.shipping_cost))}`
                            : ""}
                        </span>
                        <span className="shrink-0 text-sm font-extrabold text-[#17436A]">
                          {formatRupiah(Number(order.total_amount))}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
