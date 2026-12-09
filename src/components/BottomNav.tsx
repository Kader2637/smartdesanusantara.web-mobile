"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, MessageCircle, ShoppingBag, User } from "lucide-react";
import { useCartStore } from "@/store/cart-store";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Beranda", icon: Home },
  { href: "/layanan", label: "Layanan", icon: LayoutGrid },
  { href: "/chat", label: "Chat", icon: MessageCircle },
  { href: "/pasar", label: "Pasar", icon: ShoppingBag },
  { href: "/profil", label: "Profil", icon: User },
];

const HIDE_ON_ROUTES = [
  "/login",
  "/register",
  "/forgot-password",
  "/pasar/keranjang",
  "/pasar/checkout",
];

export function BottomNav() {
  const pathname = usePathname();
  const rawTotalItems = useCartStore((s) => s.totalItems());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const totalItems = mounted ? rawTotalItems : 0;

  if (HIDE_ON_ROUTES.some((r) => pathname.startsWith(r))) {
    return null;
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 flex shrink-0 items-center justify-around border-t border-slate-200 bg-white px-2 py-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] md:absolute">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href) ||
            (item.href === "/layanan" &&
              (pathname.startsWith("/surat") ||
                pathname.startsWith("/aspirasi") ||
                pathname.startsWith("/berita")));

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-colors relative min-w-[56px]",
              isActive
                ? "text-[#122E53] font-semibold"
                : "text-slate-400 hover:text-slate-600"
            )}
          >
            <div className="relative">
              <Icon className={cn("w-5 h-5", isActive && "stroke-[2.3px]")} />
              {item.href === "/pasar" && totalItems > 0 && (
                <span className="absolute -top-1.5 -right-2 bg-red-600 text-white text-[9px] font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
                  {totalItems > 99 ? "99+" : totalItems}
                </span>
              )}
            </div>
            <span className="text-[10px] mt-0.5">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
