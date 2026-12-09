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
import { HeaderArtwork } from "@/components/HeaderArtwork";

const SERVICES = [
  {
    title: "Surat Online",
    desc: "Ajukan surat pengantar, SKTM, SKU, dan domisili secara digital",
    href: "/surat",
    icon: FileText,
    color: "from-[#3B82C4] to-[#1E4E8C]",
  },
  {
    title: "Lacak Status Surat",
    desc: "Pantau progres verifikasi hingga unduh surat resmi PDF",
    href: "/surat/lacak",
    icon: SearchCheck,
    color: "from-[#38BDF8] to-[#087BB8]",
  },
  {
    title: "Aspirasi & Pengaduan",
    desc: "Laporkan masalah infrastruktur, kebersihan, atau pelayanan",
    href: "/aspirasi",
    icon: MessageSquarePlus,
    color: "from-[#A66AF4] to-[#6D35CF]",
  },
  {
    title: "Kabar Desa",
    desc: "Baca berita, pengumuman resmi, dan agenda kegiatan desa",
    href: "/berita",
    icon: Newspaper,
    color: "from-[#4CAF78] to-[#23734A]",
  },
  {
    title: "Pasar Desa",
    desc: "Belanja produk UMKM, sembako, dan hasil panen warga",
    href: "/pasar",
    icon: ShoppingBag,
    color: "from-[#FBBF24] to-[#E8790C]",
  },
  {
    title: "Chat Admin Desa",
    desc: "Tanya jawab langsung dengan perangkat desa secara real-time",
    href: "/chat",
    icon: MessageCircle,
    color: "from-[#38BDF8] to-[#0369A1]",
  },
];

export default function LayananPage() {
  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC]">
      <div className="relative isolate overflow-hidden rounded-b-[26px] bg-[#122E53] px-5 pb-6 pt-5 text-white">
        <HeaderArtwork variant="tiles" className="right-5 top-4" />
        <div className="relative z-10">
          <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-cyan-100/75">
            Akses Desa Digital
          </p>
          <h1 className="mt-1 text-lg font-extrabold tracking-tight">
            Layanan Warga
          </h1>
          <p className="mt-1 text-xs text-blue-100/80">
            Pilih layanan digital Desa Nusantara
          </p>
        </div>
      </div>

      <div className="p-5 space-y-3">
        {SERVICES.map((srv) => {
          const Icon = srv.icon;
          return (
            <Link
              key={srv.href}
              href={srv.href}
              className="group flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#122E53]/30 hover:shadow-md"
            >
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-white to-slate-100 p-[3px] shadow-[0_6px_14px_rgba(15,23,42,0.12)] ring-1 ring-slate-200/80"
              >
                <div
                  className={`flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br ${srv.color} text-white`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-xs font-bold text-slate-900">
                  {srv.title}
                </h2>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-500">
                  {srv.desc}
                </p>
              </div>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-400 transition-colors group-hover:bg-blue-50 group-hover:text-[#122E53]">
                <ChevronRight className="h-4 w-4" />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
