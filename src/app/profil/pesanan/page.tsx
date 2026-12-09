"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Package } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime, formatRupiah } from "@/lib/utils";

export default function RiwayatPesananPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from("orders")
          .select("*, seller_stores(name), order_items(*)")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });
        if (data) setOrders(data);
      }
      setLoading(false);
    };
    load();
  }, []);

  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC]">
      <div className="bg-[#122E53] text-white px-4 py-4 flex items-center gap-3">
        <Link
          href="/profil"
          className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="text-base font-bold">Riwayat Pesanan</h1>
      </div>

      <div className="p-4 space-y-3">
        {loading ? (
          <div className="h-28 bg-slate-200/60 animate-pulse rounded-2xl" />
        ) : orders.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
            <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-700">
              Belum ada transaksi
            </p>
          </div>
        ) : (
          orders.map((o) => (
            <div
              key={o.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-[#122E53]">
                    {o.order_number}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {o.seller_stores?.name} • {formatDateTime(o.created_at)}
                  </p>
                </div>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#122E53] capitalize">
                  {o.order_status}
                </span>
              </div>

              <div className="border-t border-b border-slate-100 py-2 space-y-1">
                {o.order_items?.map((item: any) => (
                  <div
                    key={item.id}
                    className="flex justify-between text-xs text-slate-700"
                  >
                    <span>
                      {item.product_name} ({item.quantity}x)
                    </span>
                    <span className="font-medium">
                      {formatRupiah(Number(item.subtotal))}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 uppercase font-semibold">
                  {o.payment_method}
                </span>
                <span className="font-bold text-slate-900">
                  Total: {formatRupiah(Number(o.total_amount))}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
