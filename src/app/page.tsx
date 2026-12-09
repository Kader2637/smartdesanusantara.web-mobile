"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileText,
  ShoppingBag,
  Newspaper,
  Megaphone,
  SearchCheck,
  Siren,
  ChevronRight,
  Clock,
  ShieldAlert,
  X,
  Phone,
  MessageCircle,
  User,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDate, formatRupiah } from "@/lib/utils";

interface ActivityItem {
  id: string;
  type: "surat" | "pesanan" | "aspirasi";
  title: string;
  subtitle: string;
  status: string;
  date: string;
  href: string;
}

export default function BerandaPage() {
  const [profile, setProfile] = useState<{
    full_name: string;
    dusun: string | null;
  } | null>(null);
  const [banners, setBanners] = useState<
    { id: string; title: string; subtitle: string | null; image_url: string | null }[]
  >([]);
  const [activeBanner, setActiveBanner] = useState(0);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [emergencyPhone, setEmergencyPhone] = useState("112");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHome = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const [profRes, bannerRes, lettersRes, ordersRes, aspRes, notifRes, vsRes] =
          await Promise.all([
            supabase
              .from("profiles")
              .select("full_name, dusun")
              .eq("id", user.id)
              .single(),
            supabase
              .from("banners")
              .select("id, title, subtitle, image_url")
              .eq("is_active", true)
              .order("sort_order", { ascending: true })
              .limit(3),
            supabase
              .from("letters")
              .select("id, registration_number, status, created_at, letter_categories(name)")
              .eq("user_id", user.id)
              .order("created_at", { ascending: false })
              .limit(3),
            supabase
              .from("orders")
              .select("id, order_number, total_amount, order_status, created_at")
              .eq("user_id", user.id)
              .order("created_at", { ascending: false })
              .limit(3),
            supabase
              .from("aspirations")
              .select("id, ticket_number, title, status, created_at")
              .eq("user_id", user.id)
              .order("created_at", { ascending: false })
              .limit(3),
            supabase
              .from("notifications")
              .select("id", { count: "exact", head: true })
              .eq("user_id", user.id)
              .eq("is_read", false),
            supabase.from("village_settings").select("emergency_phone").limit(1).single(),
          ]);

        if (profRes.data) setProfile(profRes.data);
        if (bannerRes.data) setBanners(bannerRes.data);
        if (notifRes.count) setUnreadCount(notifRes.count);
        if (vsRes.data?.emergency_phone) setEmergencyPhone(vsRes.data.emergency_phone);

        const combined: ActivityItem[] = [];
        lettersRes.data?.forEach((l: any) => {
          combined.push({
            id: l.id,
            type: "surat",
            title: "Status Pengajuan",
            subtitle: `${l.letter_categories?.name || "Surat"} (${l.registration_number})`,
            status: l.status,
            date: l.created_at,
            href: `/surat/lacak?reg=${l.registration_number}`,
          });
        });
        ordersRes.data?.forEach((o: any) => {
          combined.push({
            id: o.id,
            type: "pesanan",
            title: `Pesanan ${o.order_number}`,
            subtitle: `Total ${formatRupiah(Number(o.total_amount))}`,
            status: o.order_status,
            date: o.created_at,
            href: `/profil/pesanan`,
          });
        });
        aspRes.data?.forEach((a: any) => {
          combined.push({
            id: a.id,
            type: "aspirasi",
            title: a.title,
            subtitle: `Tiket ${a.ticket_number}`,
            status: a.status,
            date: a.created_at,
            href: `/aspirasi`,
          });
        });

        combined.sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        );
        setActivities(combined.slice(0, 4));
      }
      setLoading(false);
    };
    loadHome();
  }, []);

  const firstName = profile?.full_name?.split(" ")[0] || "Warga";

  // Matches Reference Image 7 Colorful Circular Icons
  const quickServices = [
    { label: "Surat Online", href: "/surat", icon: FileText, bg: "bg-[#1E4E8C]" },
    { label: "Pasar Desa", href: "/pasar", icon: ShoppingBag, bg: "bg-[#F59E0B]" },
    { label: "Kabar Desa", href: "/berita", icon: Newspaper, bg: "bg-[#2E8B57]" },
    { label: "Aspirasi", href: "/aspirasi", icon: Megaphone, bg: "bg-[#7C3AED]" },
    { label: "Lacak Surat", href: "/surat/lacak", icon: SearchCheck, bg: "bg-[#0EA5E9]" },
    { label: "Darurat", href: "#darurat", icon: Siren, bg: "bg-[#DC2626]", isEmergency: true },
  ];

  const currentBanner = banners[activeBanner] || {
    title: "Berita & Pengumuman Digital",
    subtitle: "Informasi resmi dan layanan lengkap untuk warga Desa Nusantara",
    image_url:
      "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&q=80",
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC]">
      {/* Navy Header */}
      <div className="bg-[#122E53] text-white px-5 pt-4 pb-6 rounded-b-[26px] shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-base font-bold tracking-tight">
              Halo, {profile?.full_name ? `Pak ${firstName}` : "Warga"}!
            </p>
            <p className="text-xs text-blue-100/85">Desa Nusantara</p>
          </div>
          <Link
            href="/profil"
            className="relative w-10 h-10 rounded-full bg-white/15 border border-white/25 flex items-center justify-center hover:bg-white/25 transition-colors"
          >
            <User className="w-5 h-5 text-white" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-amber-500 text-[9px] font-bold rounded-full flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </Link>
        </div>

        {/* Village Banner Card */}
        <div className="mt-4">
          <div className="relative rounded-2xl overflow-hidden bg-[#143D2B] border border-white/15 shadow-md h-32 flex flex-col justify-end p-4">
            <img
              src={
                currentBanner.image_url ||
                "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&q=80"
              }
              alt={currentBanner.title}
              className="absolute inset-0 w-full h-full object-cover opacity-65"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
            <div className="relative z-10">
              <p className="text-xs font-bold leading-snug text-white">
                {currentBanner.title}
              </p>
              {currentBanner.subtitle && (
                <p className="text-[10px] text-white/90 mt-0.5 line-clamp-2">
                  {currentBanner.subtitle}
                </p>
              )}
            </div>
          </div>

          {/* Pagination Dots */}
          <div className="flex items-center justify-center gap-1.5 mt-2.5">
            {(banners.length > 0 ? banners : [0, 1, 2]).map((_, idx) => (
              <button
                key={idx}
                onClick={() => setActiveBanner(idx % Math.max(1, banners.length))}
                className={`h-1.5 rounded-full transition-all ${
                  activeBanner === idx
                    ? "w-5 bg-white"
                    : "w-1.5 bg-white/40"
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-5 py-5 space-y-6">
        {/* 6 Colorful Circular Quick Services */}
        <div className="grid grid-cols-3 gap-y-5 gap-x-3">
          {quickServices.map((item) => {
            const Icon = item.icon;
            if (item.isEmergency) {
              return (
                <button
                  key={item.label}
                  onClick={() => setEmergencyOpen(true)}
                  className="flex flex-col items-center gap-2 group"
                >
                  <div
                    className={`w-14 h-14 rounded-full ${item.bg} text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-700 text-center">
                    {item.label}
                  </span>
                </button>
              );
            }
            return (
              <Link
                key={item.label}
                href={item.href}
                className="flex flex-col items-center gap-2 group"
              >
                <div
                  className={`w-14 h-14 rounded-full ${item.bg} text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <span className="text-[11px] font-semibold text-slate-700 text-center">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>

        {/* Aktivitas Terbaru */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900">
              Aktivitas Terbaru
            </h3>
            <Link
              href="/layanan"
              className="text-xs font-semibold text-[#122E53] hover:underline"
            >
              Lihat Semua
            </Link>
          </div>

          {loading ? (
            <div className="space-y-2.5">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-16 bg-slate-200/60 animate-pulse rounded-2xl"
                />
              ))}
            </div>
          ) : activities.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 text-center">
              <Clock className="w-7 h-7 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-medium text-slate-600">
                Belum ada aktivitas terbaru
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Ajukan surat, belanja di Pasar Desa, atau kirim aspirasi.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {activities.map((act) => (
                <Link
                  key={`${act.type}-${act.id}`}
                  href={act.href}
                  className="flex items-center gap-3 bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-2xs hover:border-[#122E53]/40 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-blue-50 text-[#122E53] flex items-center justify-center shrink-0">
                    {act.type === "surat" ? (
                      <FileText className="w-5 h-5" />
                    ) : act.type === "pesanan" ? (
                      <ShoppingBag className="w-5 h-5" />
                    ) : (
                      <Megaphone className="w-5 h-5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {act.title}
                      </p>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-[#122E53] font-semibold capitalize shrink-0">
                        {act.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {act.subtitle} • {formatDate(act.date)}
                    </p>
                    <div className="mt-1.5 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#0EA5E9] rounded-full w-2/3" />
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Emergency Modal */}
      {emergencyOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end md:items-center justify-center p-4">
          <div className="bg-white w-full max-w-[360px] rounded-2xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-red-600">
                <ShieldAlert className="w-5 h-5" />
                <h3 className="text-sm font-bold">Layanan Darurat Desa</h3>
              </div>
              <button
                onClick={() => setEmergencyOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              Hubungi petugas siaga Desa Nusantara untuk keadaan darurat
              keamanan, kesehatan, atau bencana alam.
            </p>
            <div className="space-y-2.5">
              <a
                href={`tel:${emergencyPhone}`}
                className="w-full py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-2"
              >
                <Phone className="w-4 h-4" />
                Hubungi Call Center ({emergencyPhone})
              </a>
              <Link
                href="/chat"
                onClick={() => setEmergencyOpen(false)}
                className="w-full py-2.5 px-4 bg-[#122E53] hover:bg-[#1B3D68] text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                Chat Cepat Admin Desa
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
