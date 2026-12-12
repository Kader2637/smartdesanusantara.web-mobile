"use client";

import React, { useEffect, useRef, useState } from "react";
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
import { useRealtimeRevision } from "@/components/RealtimeProvider";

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
  const bannerSwipeStartX = useRef<number | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [emergencyPhone, setEmergencyPhone] = useState("112");
  const [loading, setLoading] = useState(true);
  const realtimeRevision = useRealtimeRevision(
    "profiles",
    "banners",
    "letters",
    "letter_categories",
    "orders",
    "aspirations",
    "notifications",
    "village_settings"
  );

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
  }, [realtimeRevision]);

  const firstName = profile?.full_name?.split(" ")[0] || "Warga";

  // Matches Reference Image 7 Colorful Circular Icons
  const quickServices = [
    { label: "Surat Online", href: "/surat", icon: FileText, bg: "from-[#3B82C4] to-[#1E4E8C]" },
    { label: "Pasar Desa", href: "/pasar", icon: ShoppingBag, bg: "from-[#FBBF24] to-[#E8790C]" },
    { label: "Kabar Desa", href: "/berita", icon: Newspaper, bg: "from-[#4CAF78] to-[#23734A]" },
    { label: "Aspirasi", href: "/aspirasi", icon: Megaphone, bg: "from-[#A66AF4] to-[#6D35CF]" },
    { label: "Lacak Surat", href: "/surat/lacak", icon: SearchCheck, bg: "from-[#38BDF8] to-[#087BB8]" },
    { label: "Darurat", href: "#darurat", icon: Siren, bg: "from-[#F87171] to-[#C81E2B]", isEmergency: true },
  ];

  const bannerSlides = [
    {
      id: "featured-market",
      title: "Belanja Produk UMKM Desa",
      subtitle: "Dukung usaha lokal, belanja mudah dari warga desa.",
      image_url: "/images/cat-makanan.jpg",
      href: "/pasar",
      label: "PASAR DESA",
    },
    ...banners.map((banner) => ({
      ...banner,
      href: "/berita",
      label: "KABAR DESA",
    })),
  ];
  const currentBanner = bannerSlides[activeBanner] ?? bannerSlides[0];

  return (
    <div className="relative isolate flex-1 flex flex-col bg-[#F4F7FB]">
      <div className="relative isolate overflow-hidden rounded-b-[30px] bg-[#102A4C] px-5 pb-6 pt-4 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[76px] top-2 h-16 w-[104px]"
        >
          <svg className="h-full w-full" viewBox="0 0 104 66" fill="none">
            <path
              d="M4 60a48 48 0 0 1 96 0H4Z"
              fill="#78C7B5"
              fillOpacity=".13"
            />
            <path
              d="M20 60a32 32 0 0 1 64 0H20Z"
              fill="white"
              fillOpacity=".12"
            />
            <path
              d="M36 60a16 16 0 0 1 32 0H36Z"
              fill="#F2C36B"
              fillOpacity=".2"
            />
            <path
              d="M4 60a48 48 0 0 1 96 0M20 60a32 32 0 0 1 64 0M36 60a16 16 0 0 1 32 0"
              stroke="white"
              strokeOpacity=".38"
              strokeWidth="2"
            />
          </svg>
        </div>
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-base font-bold tracking-tight">
                Halo, {profile?.full_name ? `Pak ${firstName}` : "Warga"}!
              </p>
              <p className="text-xs text-blue-100/85">Desa Nusantara</p>
            </div>
            <Link
              href="/profil"
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/15 transition-colors hover:bg-white/25"
            >
              <User className="h-5 w-5 text-white" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[9px] font-bold">
                  {unreadCount}
                </span>
              )}
            </Link>
          </div>

          <div className="mt-4">
            <div
              className="group relative h-40 touch-pan-y select-none overflow-hidden rounded-[22px] border border-white/20 bg-[#102644] p-4 shadow-lg"
              onPointerDown={(event) => {
                bannerSwipeStartX.current = event.clientX;
              }}
              onPointerUp={(event) => {
                const startX = bannerSwipeStartX.current;
                bannerSwipeStartX.current = null;
                if (startX === null || Math.abs(event.clientX - startX) < 40) return;

                const direction = event.clientX < startX ? 1 : -1;
                setActiveBanner(
                  (current) =>
                    (current + direction + bannerSlides.length) % bannerSlides.length
                );
              }}
              onPointerCancel={() => {
                bannerSwipeStartX.current = null;
              }}
            >
              <img
                src={currentBanner.image_url || "/images/bg.png"}
                alt=""
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-[#071426]/40" />

              <div className="relative z-10 flex h-full flex-col items-start justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-2.5 py-1 text-[9px] font-bold tracking-[0.12em] text-white backdrop-blur-sm">
                  <ShoppingBag className="h-3 w-3" />
                  {currentBanner.label}
                </span>
                <div className="w-full">
                  <p className="max-w-[230px] text-base font-extrabold leading-tight text-white">
                    {currentBanner.title}
                  </p>
                  {currentBanner.subtitle && (
                    <p className="mt-1 max-w-[240px] text-[10px] leading-relaxed text-white/85 line-clamp-1">
                      {currentBanner.subtitle}
                    </p>
                  )}
                  <Link
                    href={currentBanner.href}
                    onPointerDown={(event) => event.stopPropagation()}
                    onPointerUp={(event) => event.stopPropagation()}
                    className="mt-2 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[10px] font-bold text-[#122E53] shadow-sm transition-colors hover:bg-blue-50"
                  >
                    {activeBanner === 0 ? "Belanja sekarang" : "Lihat info"}
                    <ChevronRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-center gap-1.5">
              {bannerSlides.map((banner, idx) => (
                <button
                  key={banner.id}
                  type="button"
                  aria-label={`Tampilkan slide ${idx + 1}`}
                  aria-current={activeBanner === idx ? "true" : undefined}
                  onClick={() => setActiveBanner(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    activeBanner === idx
                      ? "w-6 bg-white"
                      : "w-1.5 bg-white/40 hover:bg-white/70"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative isolate px-4 py-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        >
          <svg
            className="absolute right-1 top-5 h-28 w-24 opacity-35"
            viewBox="0 0 96 112"
            fill="none"
          >
            <path
              d="M14 6h68a8 8 0 0 1 8 8v22H6V14a8 8 0 0 1 8-8Z"
              fill="#D7E5EB"
            />
            <path
              d="M14 46h68a8 8 0 0 1 8 8v22H6V54a8 8 0 0 1 8-8Z"
              fill="#DFE8F0"
            />
            <path
              d="M14 86h68a8 8 0 0 1 8 8v12H6V94a8 8 0 0 1 8-8Z"
              fill="#DCEBE5"
            />
          </svg>
          <svg
            className="absolute bottom-5 left-1 h-20 w-20 opacity-30"
            viewBox="0 0 80 80"
            fill="none"
          >
            <rect x="7" y="7" width="30" height="30" rx="8" fill="#DCEBE5" />
            <rect x="43" y="7" width="30" height="30" rx="8" fill="#E4EAF4" />
            <rect x="7" y="43" width="30" height="30" rx="8" fill="#E4EAF4" />
            <rect x="43" y="43" width="30" height="30" rx="8" fill="#DCEBE5" />
          </svg>
        </div>
        <div className="relative z-10 flex flex-col gap-5">
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Layanan Desa</h2>
              <p className="mt-0.5 text-[10px] text-slate-500">
                Akses kebutuhan warga dengan cepat
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-500">
              6 layanan
            </span>
          </div>
          <div className="grid grid-cols-3 gap-x-2 gap-y-5">
            {quickServices.map((item) => {
              const Icon = item.icon;
              if (item.isEmergency) {
                return (
                  <button
                    key={item.label}
                    onClick={() => setEmergencyOpen(true)}
                    className="group flex flex-col items-center gap-2"
                  >
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-white to-slate-100 p-[3px] shadow-[0_8px_18px_rgba(15,23,42,0.12)] ring-1 ring-slate-200/80 transition-transform group-hover:-translate-y-1 group-hover:scale-105">
                      <div className={`flex h-full w-full items-center justify-center rounded-full border border-white/30 bg-gradient-to-br ${item.bg} text-white`}>
                        <Icon className="h-6 w-6" />
                      </div>
                    </div>
                    <span className="text-center text-[11px] font-semibold text-slate-700">
                      {item.label}
                    </span>
                  </button>
                );
              }
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className="group flex flex-col items-center gap-2"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-white to-slate-100 p-[3px] shadow-[0_8px_18px_rgba(15,23,42,0.12)] ring-1 ring-slate-200/80 transition-transform group-hover:-translate-y-1 group-hover:scale-105">
                    <div className={`flex h-full w-full items-center justify-center rounded-full border border-white/30 bg-gradient-to-br ${item.bg} text-white`}>
                      <Icon className="h-6 w-6" />
                    </div>
                  </div>
                  <span className="text-center text-[11px] font-semibold text-slate-700">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Aktivitas Terbaru */}
        <section>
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
                  className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-[#122E53]/30 hover:shadow-md"
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      act.type === "surat"
                        ? "bg-blue-50 text-blue-700"
                        : act.type === "pesanan"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-violet-50 text-violet-700"
                    }`}
                  >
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
                      <p className="truncate text-xs font-bold text-slate-900">
                        {act.title}
                      </p>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold capitalize text-slate-600">
                        {act.status}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      {act.subtitle}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1 text-[10px] text-slate-400">
                      <Clock className="h-3 w-3" />
                      <span>{formatDate(act.date)}</span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </section>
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
