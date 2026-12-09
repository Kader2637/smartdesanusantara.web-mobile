"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToastStore } from "@/store/cart-store";

const registerSchema = z
  .object({
    full_name: z.string().min(3, "Nama lengkap minimal 3 karakter"),
    nik: z
      .string()
      .length(16, "NIK harus 16 digit")
      .regex(/^\d+$/, "NIK harus berupa angka"),
    phone: z.string().min(10, "Nomor telepon minimal 10 digit"),
    email: z.string().email("Format email tidak valid"),
    address: z.string().min(5, "Alamat lengkap wajib diisi"),
    rt: z.string().min(1, "RT wajib diisi"),
    rw: z.string().min(1, "RW wajib diisi"),
    dusun: z.string().min(2, "Dusun wajib diisi"),
    password: z.string().min(6, "Kata sandi minimal 6 karakter"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok",
    path: ["confirmPassword"],
  });

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const showToast = useToastStore((s) => s.showToast);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterForm) => {
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signUp({
        email: values.email.trim(),
        password: values.password,
        options: {
          data: {
            full_name: values.full_name.trim(),
            nik: values.nik.trim(),
            phone: values.phone.trim(),
            address: values.address.trim(),
            rt: values.rt.trim(),
            rw: values.rw.trim(),
            dusun: values.dusun.trim(),
            role: "warga",
          },
        },
      });

      if (error) {
        showToast(error.message, "error");
        setLoading(false);
        return;
      }

      showToast(
        "Pendaftaran berhasil! Silakan masuk dengan akun Anda.",
        "success"
      );
      router.push("/login");
    } catch {
      showToast("Terjadi kesalahan saat mendaftar", "error");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-full flex flex-col bg-[#122E53]">
      <div className="px-5 pt-5 pb-5 flex items-center gap-3 text-white">
        <Link
          href="/login"
          className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-base font-bold">Daftar Akun Warga</h1>
          <p className="text-[11px] text-blue-100/80">
            Lengkapi data kependudukan Anda
          </p>
        </div>
      </div>

      <div className="mt-auto bg-white rounded-t-[28px] px-5 pt-6 pb-4">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-3.5"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Lengkap (Sesuai KTP)
            </label>
            <input
              {...register("full_name")}
              placeholder="Budi Santoso"
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:outline-none focus:border-[#122E53]"
            />
            {errors.full_name && (
              <p className="text-[11px] text-red-600 mt-0.5">
                {errors.full_name.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              NIK (16 Digit)
            </label>
            <input
              {...register("nik")}
              maxLength={16}
              placeholder="330101..."
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:outline-none focus:border-[#122E53]"
            />
            {errors.nik && (
              <p className="text-[11px] text-red-600 mt-0.5">
                {errors.nik.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              No. Telepon / WA
            </label>
            <input
              {...register("phone")}
              placeholder="0812..."
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:outline-none focus:border-[#122E53]"
            />
            {errors.phone && (
              <p className="text-[11px] text-red-600 mt-0.5">
                {errors.phone.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email
            </label>
            <input
              type="email"
              {...register("email")}
              placeholder="budi@email.com"
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:outline-none focus:border-[#122E53]"
            />
            {errors.email && (
              <p className="text-[11px] text-red-600 mt-0.5">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Alamat Lengkap
            </label>
            <input
              {...register("address")}
              placeholder="Jl. Melati No. 10"
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:outline-none focus:border-[#122E53]"
            />
            {errors.address && (
              <p className="text-[11px] text-red-600 mt-0.5">
                {errors.address.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                RT
              </label>
              <input
                {...register("rt")}
                placeholder="003"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50/50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                RW
              </label>
              <input
                {...register("rw")}
                placeholder="002"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50/50"
              />
            </div>
          </div>

          <div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Dusun
              </label>
              <textarea
                {...register("dusun")}
                rows={2}
                placeholder="Krajan"
                className="w-full resize-none px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:outline-none focus:border-[#122E53]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kata Sandi
              </label>
              <input
                type="password"
                {...register("password")}
                placeholder="Min 6 karakter"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50/50"
              />
              {errors.password && (
                <p className="text-[11px] text-red-600 mt-0.5">
                  {errors.password.message}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Konfirmasi
              </label>
              <input
                type="password"
                {...register("confirmPassword")}
                placeholder="Ulangi sandi"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50/50"
              />
              {errors.confirmPassword && (
                <p className="text-[11px] text-red-600 mt-0.5">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 mt-2 bg-[#122E53] hover:bg-[#1B3D68] text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Daftar Sekarang
          </button>
        </form>

        <p className="text-center text-xs text-slate-500 mt-2">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-semibold text-[#122E53]">
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  );
}
