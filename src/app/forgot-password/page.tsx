"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToastStore } from "@/store/cart-store";

export default function ForgotPasswordPage() {
  const showToast = useToastStore((s) => s.showToast);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes("@")) {
      showToast("Masukkan alamat email yang valid", "error");
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    setLoading(false);

    if (error) {
      showToast(error.message, "error");
      return;
    }
    setSent(true);
    showToast("Tautan reset kata sandi telah dikirim ke email Anda", "success");
  };

  return (
    <div className="min-h-full flex flex-col bg-[#122E53]">
      <div className="px-5 pt-5 pb-5 flex items-center gap-3 text-white">
        <Link
          href="/login"
          className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-base font-bold">Lupa Kata Sandi</h1>
          <p className="text-[11px] text-blue-100/80">
            Pulihkan akses akun Smart Desa Anda
          </p>
        </div>
      </div>

      <div className="flex-1 bg-white rounded-t-[28px] px-6 pt-8 pb-8">
        {sent ? (
          <div className="text-center py-8">
            <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <MailCheck className="w-7 h-7" />
            </div>
            <h2 className="text-base font-bold text-slate-900">
              Email Terkirim!
            </h2>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              Kami telah mengirimkan instruksi pengaturan ulang kata sandi ke{" "}
              <span className="font-semibold text-slate-800">{email}</span>.
            </p>
            <Link
              href="/login"
              className="mt-6 inline-block w-full py-3 bg-[#122E53] text-white text-sm font-semibold rounded-xl"
            >
              Kembali ke Masuk
            </Link>
          </div>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">
              Masukkan alamat email yang terdaftar pada akun Smart Desa
              Nusantara untuk menerima tautan reset kata sandi.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Terdaftar
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                required
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:outline-none focus:border-[#122E53]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#122E53] hover:bg-[#1B3D68] text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Kirim Tautan Reset
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
