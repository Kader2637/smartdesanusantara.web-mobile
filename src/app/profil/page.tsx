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

export default function ProfilPage() {
  const router = useRouter();
  const showToast = useToastStore((s) => s.showToast);

  const [profile, setProfile] = useState<any>(null);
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
    <div className="flex-1 flex flex-col bg-[#F8FAFC]">
      <div className="bg-[#122E53] text-white px-5 pt-6 pb-8 rounded-b-[28px]">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-full bg-white/15 border border-white/25 flex items-center justify-center">
            <User className="w-7 h-7" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold truncate">
              {profile?.full_name || "Warga Desa"}
            </h1>
            <p className="text-xs text-blue-100/80">
              NIK: {profile?.nik || "-"}
            </p>
            <span className="inline-block mt-1 px-2 py-0.5 bg-emerald-500/20 text-emerald-200 text-[10px] font-semibold rounded-full">
              {profile?.is_verified ? "Akun Terverifikasi" : "Warga Terdaftar"}
            </span>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Quick Links */}
        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
          <Link
            href="/profil/pesanan"
            className="flex items-center justify-between p-4 hover:bg-slate-50"
          >
            <div className="flex items-center gap-3">
              <ShoppingBag className="w-4 h-4 text-[#122E53]" />
              <span className="text-xs font-semibold text-slate-800">
                Riwayat Transaksi & Pesanan
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>
          <Link
            href="/surat"
            className="flex items-center justify-between p-4 hover:bg-slate-50"
          >
            <div className="flex items-center gap-3">
              <FileText className="w-4 h-4 text-[#122E53]" />
              <span className="text-xs font-semibold text-slate-800">
                Riwayat Pengajuan Surat
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>
        </div>

        {/* Data Diri & Alamat */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#122E53]" />
              Data Diri & Alamat
            </h2>
            <button
              onClick={() => setEditing(!editing)}
              className="text-xs font-semibold text-[#122E53] hover:underline"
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
                  className="w-full mt-1 px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600">
                  No. Telepon
                </label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full mt-1 px-3 py-2 text-xs border border-slate-200 rounded-xl"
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
                  className="w-full mt-1 px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  placeholder="RT"
                  value={form.rt}
                  onChange={(e) => setForm({ ...form, rt: e.target.value })}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
                <input
                  placeholder="RW"
                  value={form.rw}
                  onChange={(e) => setForm({ ...form, rw: e.target.value })}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
                <input
                  placeholder="Dusun"
                  value={form.dusun}
                  onChange={(e) => setForm({ ...form, dusun: e.target.value })}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 bg-[#122E53] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5"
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
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Email</span>
                <span className="font-medium text-slate-900">
                  {profile?.email || "-"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Telepon</span>
                <span className="font-medium text-slate-900">
                  {profile?.phone || "-"}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Alamat</span>
                <span className="font-medium text-slate-900 text-right">
                  {profile?.address || "-"}{" "}
                  {profile?.rt ? `RT ${profile.rt}/RW ${profile.rw}` : ""}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Dusun</span>
                <span className="font-medium text-slate-900">
                  {profile?.dusun || "-"}
                </span>
              </div>
            </div>
          )}
        </div>

        <button
          onClick={handleLogout}
          className="w-full py-3 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-bold rounded-xl flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" />
          Keluar dari Akun
        </button>
      </div>
    </div>
  );
}
