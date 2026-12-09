"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  ShoppingBag,
  FileText,
  LogOut,
  ChevronRight,
  Save,
  Loader2,
  MapPin,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToastStore } from "@/store/cart-store";

interface ProfileData {
  id: string;
  full_name: string | null;
  phone: string | null;
  address: string | null;
  rt: string | null;
  rw: string | null;
  dusun: string | null;
  nik: string | null;
  email: string | null;
  is_verified: boolean;
}

export default function ProfilPage() {
  const router = useRouter();
  const showToast = useToastStore((s) => s.showToast);

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    address: "",
    rt: "",
    rw: "",
    dusun: "",
  });

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();
        if (data) {
          setProfile(data);
          setForm({
            full_name: data.full_name || "",
            phone: data.phone || "",
            address: data.address || "",
            rt: data.rt || "",
            rw: data.rw || "",
            dusun: data.dusun || "",
          });
        }
      }
    };
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: form.full_name,
        phone: form.phone,
        address: form.address,
        rt: form.rt,
        rw: form.rw,
        dusun: form.dusun,
      })
      .eq("id", profile.id);

    setSaving(false);
    if (error) {
      showToast("Gagal memperbarui profil", "error");
      return;
    }
    setProfile({ ...profile, ...form });
    setEditing(false);
    showToast("Profil berhasil diperbarui", "success");
  };

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F4F7FB]">
      <div className="relative overflow-hidden rounded-b-[32px] bg-gradient-to-br from-[#102A4C] via-[#153A66] to-[#0F766E] px-5 pb-8 pt-5 text-white shadow-lg shadow-[#102A4C]/15">
        <div aria-hidden="true" className="absolute -right-10 -top-14 h-44 w-44 rounded-full border-[24px] border-white/5" />
        <div aria-hidden="true" className="absolute -bottom-16 right-16 h-36 w-36 rounded-full bg-white/5 blur-2xl" />
        <div className="relative">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-100/80">
            Akun warga
          </p>
          <h1 className="mt-1 text-xl font-extrabold tracking-tight">
            Profil Saya
          </h1>
          <p className="mt-1 text-xs text-blue-100/80">
            Kelola informasi dan aktivitas Anda
          </p>

          <div className="mt-5 flex items-center gap-3.5 rounded-[22px] border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 shadow-inner">
              <User className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-base font-bold">
                {profile?.full_name || "Warga Desa"}
              </h2>
              <p className="mt-0.5 truncate text-[11px] text-blue-100/80">
                NIK: {profile?.nik || "-"}
              </p>
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 text-[10px] font-semibold text-emerald-100">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                {profile?.is_verified ? "Akun terverifikasi" : "Warga terdaftar"}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4 px-4 py-5">
        {/* Quick Links */}
        <div className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-sm shadow-slate-200/60 divide-y divide-slate-100">
          <Link
            href="/profil/pesanan"
            className="flex items-center justify-between gap-3 p-4 transition-colors hover:bg-slate-50"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <ShoppingBag className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-xs font-bold text-slate-800">Transaksi & Pesanan</span>
                <span className="mt-0.5 block text-[10px] text-slate-500">Lihat riwayat belanja Anda</span>
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>
          <Link
            href="/surat"
            className="flex items-center justify-between gap-3 p-4 transition-colors hover:bg-slate-50"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <FileText className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-xs font-bold text-slate-800">Pengajuan Surat</span>
                <span className="mt-0.5 block text-[10px] text-slate-500">Pantau status surat desa</span>
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>
        </div>

        {/* Data Diri & Alamat */}
        <div className="rounded-[24px] border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-200/60">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <MapPin className="h-4 w-4" />
              </span>
              Data diri & alamat
            </h2>
            <button
              onClick={() => setEditing(!editing)}
              className="rounded-full bg-slate-100 px-3 py-1.5 text-[10px] font-bold text-[#122E53] transition-colors hover:bg-slate-200"
            >
              {editing ? "Batal" : "Edit Profil"}
            </button>
          </div>

          {editing ? (
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600">
                  Nama Lengkap
                </label>
                <input
                  value={form.full_name}
                  onChange={(e) =>
                    setForm({ ...form, full_name: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs outline-none transition focus:border-[#122E53] focus:bg-white focus:ring-2 focus:ring-[#122E53]/10"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600">
                  No. Telepon
                </label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs outline-none transition focus:border-[#122E53] focus:bg-white focus:ring-2 focus:ring-[#122E53]/10"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600">
                  Alamat
                </label>
                <input
                  value={form.address}
                  onChange={(e) =>
                    setForm({ ...form, address: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs outline-none transition focus:border-[#122E53] focus:bg-white focus:ring-2 focus:ring-[#122E53]/10"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  placeholder="RT"
                  value={form.rt}
                  onChange={(e) => setForm({ ...form, rt: e.target.value })}
                  className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs outline-none transition focus:border-[#122E53] focus:bg-white focus:ring-2 focus:ring-[#122E53]/10"
                />
                <input
                  placeholder="RW"
                  value={form.rw}
                  onChange={(e) => setForm({ ...form, rw: e.target.value })}
                  className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs outline-none transition focus:border-[#122E53] focus:bg-white focus:ring-2 focus:ring-[#122E53]/10"
                />
                <input
                  placeholder="Dusun"
                  value={form.dusun}
                  onChange={(e) => setForm({ ...form, dusun: e.target.value })}
                  className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs outline-none transition focus:border-[#122E53] focus:bg-white focus:ring-2 focus:ring-[#122E53]/10"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#122E53] py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#1B3D68] disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Simpan Perubahan
              </button>
            </form>
          ) : (
            <div className="divide-y divide-slate-100">
              {[
                ["Email", profile?.email],
                ["Telepon", profile?.phone],
                ["Alamat", profile?.address],
                [
                  "RT / RW",
                  profile?.rt ? `RT ${profile.rt} / RW ${profile.rw || "-"}` : null,
                ],
                ["Dusun", profile?.dusun],
              ].map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <span className="text-[11px] text-slate-500">{label}</span>
                  <span className="max-w-[65%] break-words text-right text-xs font-semibold text-slate-800">
                    {value || "-"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-100 bg-white py-3.5 text-xs font-bold text-red-600 shadow-sm transition-colors hover:bg-red-50"
        >
          <LogOut className="w-4 h-4" />
          Keluar dari Akun
        </button>
      </div>
    </div>
  );
}
