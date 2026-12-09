"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToastStore } from "@/store/cart-store";

const loginSchema = z.object({
  identifier: z.string().min(3, "Masukkan NIK, Nomor Telepon, atau Email"),
  password: z.string().min(6, "Kata sandi minimal 6 karakter"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const showToast = useToastStore((s) => s.showToast);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginForm) => {
    setLoading(true);
    try {
      const supabase = createClient();
      let loginEmail = values.identifier.trim();

      if (!loginEmail.includes("@")) {
        const { data: resolvedEmail, error: rpcError } = await supabase.rpc(
          "get_login_email",
          { identifier: loginEmail }
        );
        if (rpcError || !resolvedEmail) {
          showToast("NIK atau Nomor Telepon tidak ditemukan", "error");
          setLoading(false);
          return;
        }
        loginEmail = resolvedEmail;
      }

      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password: values.password,
      });

      if (error || !authData.user) {
        showToast(
          error?.message === "Invalid login credentials"
            ? "Kata sandi atau akun salah"
            : error?.message || "Gagal masuk",
          "error"
        );
        setLoading(false);
        return;
      }

      // Enforce Warga-only RBAC on smart-desa-warga
      const { data: rolesData } = await supabase
        .from("user_roles")
        .select("roles(name)")
        .eq("user_id", authData.user.id);

      const roleNames = (rolesData || [])
        .map((r: any) => r.roles?.name)
        .filter(Boolean);

      if (!roleNames.includes("warga")) {
        await supabase.auth.signOut();
        showToast(
          "Akses ditolak: Akun Admin/Penjual harus masuk melalui Portal Admin (localhost:3001)",
          "error"
        );
        setLoading(false);
        return;
      }

      showToast("Selamat datang di Smart Desa Nusantara!", "success");
      router.push("/");
      router.refresh();
    } catch {
      showToast("Terjadi kesalahan saat masuk", "error");
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setValue("identifier", "1234567890123456");
    setValue("password", "Password123!");
  };

  return (
    <div className="relative min-h-full flex-1 flex flex-col bg-[#DCEEFF] overflow-hidden">
      {/* Full Background from Top to Bottom behind the Card */}
      <div className="absolute inset-0 z-0">
        <img
          src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=900&q=80"
          alt="Desa Nusantara"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#DCEEFF]/90 via-[#DCEEFF]/30 to-[#122E53]/40" />
      </div>

      {/* Top Brand Logo */}
      <div className="relative z-10 pt-6 pb-4 px-6 flex items-center justify-center gap-2.5">
        <img
          src="/images/smart-desa-logo.jpg"
          alt="SmartDesa Nusantara"
          className="w-12 h-12 rounded-xl object-contain bg-white p-1 shadow-sm"
        />
        <div className="leading-tight">
          <p className="text-xl font-extrabold text-[#122E53] tracking-tight">
            SmartDesa
          </p>
          <p className="text-base font-bold text-[#122E53] -mt-1">Nusantara</p>
        </div>
      </div>

      {/* Spacer pushes card down to the bottom half */}
      <div className="flex-1 min-h-[160px]" />

      {/* Bottom White Card */}
      <div className="relative z-10 bg-white rounded-t-[30px] px-6 pt-6 pb-6 shadow-[0_-10px_30px_rgba(18,46,83,0.14)]">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Nomor Telepon / NIK
            </label>
            <input
              type="text"
              placeholder="083333333333 atau 1234567890123456"
              {...register("identifier")}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#122E53]/20 focus:border-[#122E53] bg-white"
            />
            {errors.identifier && (
              <p className="text-[11px] text-red-600 mt-1">
                {errors.identifier.message}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-800">
                Kata Sandi
              </label>
              <Link
                href="/forgot-password"
                className="text-[11px] font-medium text-[#122E53] hover:underline"
              >
                Lupa kata sandi?
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Masukkan kata sandi"
                {...register("password")}
                className="w-full px-3.5 py-2.5 pr-10 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#122E53]/20 focus:border-[#122E53] bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="text-[11px] text-red-600 mt-1">
                {errors.password.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#122E53] hover:bg-[#1B3D68] text-white text-sm font-semibold rounded-full transition-colors flex items-center justify-center gap-2 disabled:opacity-60 shadow-sm"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Masuk
          </button>
        </form>

        <button
          type="button"
          onClick={fillDemo}
          className="w-full mt-2.5 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-medium rounded-full transition-colors"
        >
          Isi Akun Demo Warga (Pak Budi)
        </button>

        <p className="text-center text-xs text-slate-500 mt-4">
          Belum punya akun?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#122E53] hover:underline"
          >
            Daftar sekarang
          </Link>
        </p>
      </div>
    </div>
  );
}
