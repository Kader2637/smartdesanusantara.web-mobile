"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Loader2,
  MapPin,
  Send,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToastStore } from "@/store/cart-store";
import { HeaderArtwork } from "@/components/HeaderArtwork";
import { useRealtimeRevision } from "@/components/RealtimeProvider";

export default function BuatPengaduanPage() {
  const showToast = useToastStore((s) => s.showToast);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [categories, setCategories] = useState<any[]>([]);
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [locationText, setLocationText] = useState("RT 03, Desa Nusantara");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [ticketNumber, setTicketNumber] = useState("");
  const realtimeRevision = useRealtimeRevision("aspiration_categories");

  useEffect(() => {
    const loadCats = async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("aspiration_categories")
        .select("*")
        .eq("is_active", true);
      if (data && data.length > 0) {
        setCategories(data);
        setCategoryId((current) =>
          data.some((category) => category.id === current)
            ? current
            : data[0].id
        );
      }
    };
    loadCats();
  }, [realtimeRevision]);

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !categoryId) {
      showToast("Lengkapi judul, kategori, dan deskripsi laporan", "error");
      return;
    }
    setStep(2);
  };

  const handleSubmit = async () => {
    if (!locationText.trim()) {
      showToast("Lokasi kejadian wajib diisi", "error");
      return;
    }
    setSubmitting(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        showToast("Silakan login ulang", "error");
        setSubmitting(false);
        return;
      }

      const generatedTicket = `ASP-${new Date().getFullYear()}-${Math.floor(
        1000 + Math.random() * 9000
      )}`;

      const { data: asp, error } = await supabase
        .from("aspirations")
        .insert({
          ticket_number: generatedTicket,
          user_id: user.id,
          category_id: categoryId,
          title: title.trim(),
          description: description.trim(),
          location_text: locationText.trim(),
          is_anonymous: isAnonymous,
          priority: "medium",
          status: "baru",
        })
        .select("id, ticket_number")
        .single();

      if (error || !asp) {
        showToast(error?.message || "Gagal mengirim laporan", "error");
        setSubmitting(false);
        return;
      }

      if (file) {
        const ext = file.name.split(".").pop() || "jpg";
        const filePath = `${user.id}/${asp.id}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("aspirations")
          .upload(filePath, file, { upsert: true });
        if (!upErr) {
          const { data: urlData } = supabase.storage
            .from("aspirations")
            .getPublicUrl(filePath);
          await supabase.from("aspiration_attachments").insert({
            aspiration_id: asp.id,
            file_url: urlData.publicUrl,
            file_type: file.type,
          });
        }
      }

      setTicketNumber(asp.ticket_number);
      setStep(3);
      showToast("Aspirasi berhasil dikirim!", "success");
    } catch {
      showToast("Terjadi kesalahan", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (step === 3) {
    return (
      <div className="flex-1 flex flex-col bg-white">
        <div className="relative isolate overflow-hidden bg-[#122E53] px-4 py-4 text-center text-white">
          <HeaderArtwork variant="tiles" compact className="right-4 top-1" />
          <h1 className="relative z-10 text-base font-bold">Pengaduan Terkirim</h1>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-40 h-40 rounded-2xl overflow-hidden mb-4 flex items-center justify-center bg-emerald-50/40 p-3">
            <img
              src="/images/success-surat.jpg"
              alt="Aspirasi Terkirim"
              className="w-full h-full object-contain"
            />
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            Aspirasi Berhasil Dikirim!
          </h2>
          <p className="text-xs font-semibold text-[#122E53] mt-1">
            Tiket: {ticketNumber}
          </p>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed max-w-[280px]">
            Laporan Anda akan segera ditindaklanjuti oleh perangkat desa
            terkait. Anda dapat memantau perkembangannya melalui menu riwayat.
          </p>
          <div className="w-full space-y-2.5 mt-8">
            <Link
              href="/aspirasi"
              className="block w-full py-3 bg-[#122E53] text-white text-xs font-bold rounded-xl"
            >
              Pantau Status Aduan
            </Link>
            <Link
              href="/"
              className="block w-full py-3 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC]">
      <div className="relative isolate overflow-hidden rounded-b-[20px] bg-[#122E53] px-4 pb-5 pt-4 text-white">
        <HeaderArtwork variant="steps" compact className="right-4 top-2" />
        <div className="relative z-10">
        <div className="flex items-center gap-2.5">
          <Link
            href="/aspirasi"
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-base font-bold">
              {step === 1 ? "Buat Pengaduan" : "Konfirmasi Pengaduan"}
            </h1>
            <p className="text-[11px] text-blue-100/80">
              Langkah {step} dari 2
            </p>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 flex-1">
        {step === 1 ? (
          <form
            onSubmit={handleNext}
            className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3.5"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Judul Laporan
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Masukkan judul singkat masalah"
                required
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:border-[#122E53]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kategori
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:border-[#122E53]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Deskripsi
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan detail laporan Anda..."
                required
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:border-[#122E53]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Unggah Bukti Foto
              </label>
              <label className="border-2 border-dashed border-slate-200 rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer hover:border-[#122E53]/40">
                <Camera className="w-6 h-6 text-slate-400 mb-1" />
                <span className="text-[11px] text-slate-500">
                  {file ? file.name : "Ambil Foto atau Unggah dari Galeri"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-[#122E53] hover:bg-[#1B3D68] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2"
            >
              Selanjutnya
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="h-32 w-full bg-slate-100 relative">
                <img
                  src="/images/map-desa.jpg"
                  alt="Peta Lokasi Desa"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1 mb-1">
                    <MapPin className="w-3.5 h-3.5 text-[#122E53]" />
                    Lokasi Kejadian
                  </label>
                  <input
                    type="text"
                    value={locationText}
                    onChange={(e) => setLocationText(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:border-[#122E53]"
                  />
                </div>

                <label className="flex items-center justify-between pt-2 border-t border-slate-100 cursor-pointer">
                  <span className="text-xs font-semibold text-slate-800">
                    Kirim sebagai Anonim (Rahasia)
                  </span>
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="w-4 h-4 accent-[#122E53]"
                  />
                </label>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 text-xs space-y-1">
              <p className="font-bold text-slate-900">{title}</p>
              <p className="text-slate-600">{description}</p>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-3 border border-slate-200 bg-white text-slate-700 text-xs font-bold rounded-xl"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="flex-1 py-3 bg-[#122E53] hover:bg-[#1B3D68] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                Kirim Pengaduan
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
