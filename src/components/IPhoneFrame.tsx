"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Wifi, Battery, Signal } from "lucide-react";

const LIGHT_STATUS_ROUTES = [
  "/login",
  "/pasar/keranjang",
  "/pasar/checkout",
];

export function IPhoneFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isProductDetail =
    pathname.startsWith("/pasar/") &&
    !pathname.startsWith("/pasar/keranjang") &&
    !pathname.startsWith("/pasar/checkout");

  const isLightStatus =
    LIGHT_STATUS_ROUTES.some((r) => pathname.startsWith(r)) || isProductDetail;

  const statusBg = pathname.startsWith("/login")
    ? "bg-[#DCEEFF] text-slate-900"
    : isProductDetail
    ? "bg-[#DCEAF7] text-slate-900"
    : isLightStatus
    ? "bg-white text-slate-900"
    : "bg-[#122E53] text-white";

  return (
    <div className="min-h-dvh w-full bg-[#E5E9F0] md:flex md:items-center md:justify-center md:py-6 md:px-4">
      {/* Desktop iPhone 15/16 Pro Frame */}
      <div className="relative w-full min-h-dvh md:min-h-0 md:w-[412px] md:h-[866px] md:bg-[#161618] md:p-[11px] md:rounded-[54px] md:shadow-[0_35px_80px_-15px_rgba(18,46,83,0.4),0_0_0_2px_#3a3a3f]">
        {/* Side Hardware Buttons (Desktop only) */}
        <div className="hidden md:block absolute -left-[3px] top-[120px] w-[3px] h-[28px] bg-[#2c2c2e] rounded-l-sm" />
        <div className="hidden md:block absolute -left-[3px] top-[170px] w-[3px] h-[52px] bg-[#2c2c2e] rounded-l-sm" />
        <div className="hidden md:block absolute -left-[3px] top-[234px] w-[3px] h-[52px] bg-[#2c2c2e] rounded-l-sm" />
        <div className="hidden md:block absolute -right-[3px] top-[190px] w-[3px] h-[76px] bg-[#2c2c2e] rounded-r-sm" />

        {/* Screen Container */}
        <div className="w-full min-h-dvh md:min-h-0 md:h-full bg-[#F8FAFC] md:rounded-[43px] overflow-hidden relative flex flex-col">
          {/* Adaptive iOS Status Bar + Dynamic Island (Desktop) */}
          <div
            className={`hidden md:flex items-center justify-between px-7 pt-3 pb-1.5 shrink-0 z-40 select-none transition-colors ${statusBg}`}
          >
            <span className="text-[13px] font-semibold tracking-tight w-12">
              9:41
            </span>
            {/* Dynamic Island */}
            <div className="w-[106px] h-[28px] bg-black rounded-full flex items-center justify-end pr-2.5 shadow-inner">
              <div className="w-2.5 h-2.5 rounded-full bg-[#1a1a2e] ring-1 ring-slate-800" />
            </div>
            <div className="flex items-center gap-1.5 w-12 justify-end">
              <Signal className="w-3.5 h-3.5" />
              <Wifi className="w-3.5 h-3.5" />
              <Battery className="w-4 h-4" />
            </div>
          </div>

          {/* App Content */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden relative flex flex-col no-scrollbar">
            {children}
          </div>

          {/* Safe Area Home Indicator (Desktop) */}
          <div className="hidden md:flex justify-center pb-2 pt-1 bg-white shrink-0 z-40">
            <div className="w-32 h-1 bg-slate-900/80 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
