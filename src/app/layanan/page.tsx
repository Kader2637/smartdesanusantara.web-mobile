"use client";

import React from "react";
import Link from "next/link";
import {
  FileText,
  SearchCheck,
  MessageSquarePlus,
  Newspaper,
  ShoppingBag,
  MessageCircle,
  ChevronRight,
} from "lucide-react";

const SERVICES = [
  {
    title: "Surat Online",
    desc: "Ajukan surat pengantar, SKTM, SKU, dan domisili secara digital",
    href: "/surat",
    icon: FileText,
    color: "bg-[#1E4E8C] text-white",
  },
  {
    title: "Lacak Status Surat",
    desc: "Pantau progres verifikasi hingga unduh surat resmi PDF",
    href: "/surat/lacak",
    icon: SearchCheck,
    color: "bg-[#0EA5E9] text-white",
  },
  {
    title: "Aspirasi & Pengaduan",
    desc: "Laporkan masalah infrastruktur, kebersihan, atau pelayanan",
    href: "/aspirasi",
    icon: MessageSquarePlus,
    color: "bg-[#7C3AED] text-white",
  },
  {
    title: "Kabar Desa",
    desc: "Baca berita, pengumuman resmi, dan agenda kegiatan desa",
    href: "/berita",
    icon: Newspaper,
    color: "bg-[#2E8B57] text-white",
  },
  {
    title: "Pasar Desa",
    desc: "Belanja produk UMKM, sembako, dan hasil panen warga",
    href: "/pasar",
    icon: ShoppingBag,
    color: "bg-[#F59E0B] text-white",
  },
  {
    title: "Chat Admin Desa",
    desc: "Tanya jawab langsung dengan perangkat desa secara real-time",
    href: "/chat",
    icon: MessageCircle,
    color: "bg-[#0284C7] text-white",
  },
];

export default function LayananPage() {
  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC]">
      <div className="bg-[#122E53] text-white px-5 pt-5 pb-6 rounded-b-[24px]">
        <h1 className="text-base font-bold">Layanan Warga</h1>
        <p className="text-xs text-blue-100/80 mt-0.5">
          Pilih layanan digital Desa Nusantara
        </p>
      </div>

      <div className="p-5 space-y-3">
        {SERVICES.map((srv) => {
          const Icon = srv.icon;
          return (
            <Link
              key={srv.href}
              href={srv.href}
              className="flex items-center gap-3.5 bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs hover:border-[#122E53]/40 transition-colors"
            >
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${srv.color}`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-xs font-bold text-slate-900">
                  {srv.title}
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                  {srv.desc}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
