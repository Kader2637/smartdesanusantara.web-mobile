"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  UploadCloud,
  CheckCircle2,
  Loader2,
  Send,
  FileCheck2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useToastStore } from "@/store/cart-store";
import { HeaderArtwork } from "@/components/HeaderArtwork";
import { useRealtimeRevision } from "@/components/RealtimeProvider";

function AjukanSuratContent() {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get("category") || "";
  const showToast = useToastStore((s) => s.showToast);
  const categoryRevision = useRealtimeRevision("letter_categories");
  const lastCategoryRevision = useRef(categoryRevision);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [categories, setCategories] = useState<any[]>([]);
  const [categoryId, setCategoryId] = useState(initialCat);
  const [fullName, setFullName] = useState("");
  const [nik, setNik] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [purpose, setPurpose] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [regNumber, setRegNumber] = useState("");
  const [pendingLetter, setPendingLetter] = useState<{
    id: string;
    registration_number: string;
  } | null>(null);
  const [submissionError, setSubmissionError] = useState("");

  useEffect(() => {
    const loadInitial = async () => {
      const supabase = createClient();
      const [catRes, userRes] = await Promise.all([
        supabase
          .from("letter_categories")
          .select("*")
          .eq("is_active", true)
          .order("name"),
        supabase.auth.getUser(),
      ]);
      if (catRes.data) {
        setCategories(catRes.data);
        if (!initialCat && catRes.data.length > 0) {
          setCategoryId(catRes.data[0].id);
        }
      }
      if (userRes.data.user) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("full_name, nik, phone, address")
          .eq("id", userRes.data.user.id)
          .single();
        if (prof) {
          setFullName(prof.full_name || "");
          setNik(prof.nik || "");
          setPhone(prof.phone || "");
          setAddress(prof.address || "");
        }
      }
    };
    loadInitial();
  }, [initialCat]);

  useEffect(() => {
    if (lastCategoryRevision.current === categoryRevision) return;
    lastCategoryRevision.current = categoryRevision;

    const refreshCategories = async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("letter_categories")
        .select("*")
        .eq("is_active", true)
        .order("name");
      if (error) {
        showToast("Gagal memperbarui kategori surat.", "error");
        return;
      }

      const updatedCategories = data ?? [];
      setCategories(updatedCategories);
      setCategoryId((current) =>
        updatedCategories.some((category) => category.id === current)
          ? current
          : updatedCategories[0]?.id ?? ""
      );
    };

    void refreshCategories();
  }, [categoryRevision, showToast]);

  const selectedCatName =
    categories.find((c) => c.id === categoryId)?.name || "Surat Online";

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId || !fullName.trim() || nik.length !== 16 || !purpose.trim()) {
      showToast("Lengkapi semua data (NIK harus 16 digit)", "error");
      return;
    }
    setStep(2);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setSubmissionError("");
    try {
      const supabase = createClient();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) {
        throw new Error("Silakan login ulang sebelum mengirim pengajuan.");
      }

      let fileExtension = "";
      if (file) {
        if (file.size > 5 * 1024 * 1024) {
          throw new Error("Ukuran lampiran melebihi batas 5MB.");
        }
        const ext = file.name.split(".").pop()?.toLowerCase();
        if (!ext || !["jpg", "jpeg", "png", "pdf"].includes(ext)) {
          throw new Error("Format lampiran harus JPG, PNG, atau PDF.");
        }
        fileExtension = ext;
      }

      let letter = pendingLetter;
      if (!letter) {
        const generatedReg = `SR-${new Date().getFullYear()}-${Math.floor(
          1000 + Math.random() * 9000
        )}`;
        const { data, error } = await supabase
          .from("letters")
          .insert({
            registration_number: generatedReg,
            user_id: user.id,
            category_id: categoryId,
            applicant_name: fullName.trim(),
            applicant_nik: nik.trim(),
            applicant_phone: phone.trim(),
            applicant_address: address.trim(),
            purpose: purpose.trim(),
            status: "menunggu",
          })
          .select("id, registration_number")
          .single();

        if (error || !data) {
          throw new Error(error?.message || "Gagal membuat pengajuan surat.");
        }
        letter = data;
        setPendingLetter(letter);
      }

      if (file) {
        const filePath = `${user.id}/${letter.id}.${fileExtension}`;
        const { error: uploadErr } = await supabase.storage
          .from("letters")
          .upload(filePath, file, { upsert: true });

        if (uploadErr) {
          throw new Error(`Unggah lampiran gagal: ${uploadErr.message}`);
        }

        const { error: documentErr } = await supabase
          .from("letter_documents")
          .insert({
            letter_id: letter.id,
            document_name: file.name,
            file_path: filePath,
            file_url: null,
            file_type: file.type,
          });
        if (documentErr) {
          throw new Error(
            `Lampiran tersimpan tetapi pencatatan gagal: ${documentErr.message}`
          );
        }
      }

      setRegNumber(letter.registration_number);
      setStep(3);
      showToast("Pengajuan surat berhasil dikirim!", "success");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Terjadi kesalahan sistem.";
      setSubmissionError(message);
      showToast(message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (step === 3) {
    return (
      <div className="flex-1 flex flex-col bg-white">
        <div className="relative isolate overflow-hidden rounded-b-[28px] bg-[#122E53] px-4 pb-5 pt-5 text-center text-white">
          <HeaderArtwork variant="tiles" compact className="right-4 top-2" />
          <div className="relative z-10">
          <h1 className="mb-3 text-base font-bold text-white">
            Pengajuan Selesai
          </h1>
          <div className="w-48 h-44 rounded-2xl overflow-hidden mx-auto flex items-center justify-center bg-white/80 p-2 shadow-xs">
            <img
              src="/images/success-surat.jpg"
              alt="Pengajuan Berhasil"
              className="w-full h-full object-contain"
            />
          </div>
          </div>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <h2 className="text-lg font-bold text-slate-900">
            Pengajuan Berhasil Dikirim!
          </h2>
          <p className="text-xs font-semibold text-[#122E53] mt-1">
            No. Registrasi: {regNumber}
          </p>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed max-w-[280px]">
            Surat Anda telah berhasil dikirim dan sedang dalam proses verifikasi
            oleh pihak desa. Anda dapat memantau statusnya di menu Lacak Surat.
          </p>
          <div className="w-full space-y-2.5 mt-8">
            <Link
              href={`/surat/lacak?reg=${regNumber}`}
              className="block w-full py-3 bg-[#122E53] text-white text-xs font-bold rounded-xl"
            >
              Pantau Status Pengajuan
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
        <HeaderArtwork variant="ledger" compact className="right-4 top-2" />
        <div className="relative z-10">
        <div className="flex items-center gap-2.5">
          <Link
            href="/surat"
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-base font-bold">Formulir Pengajuan</h1>
            <p className="text-[11px] text-blue-100/80">{selectedCatName}</p>
            </div>
          </div>
        </div>

        {/* Stepper */}
        <div className="mt-4">
          <div className="flex justify-between text-[11px] text-blue-100 mb-1.5">
            <span>Langkah {step} dari 2</span>
            <span>{step === 1 ? "Lengkapi Data" : "Unggah Berkas"}</span>
          </div>
          <div className="h-1.5 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all"
              style={{ width: step === 1 ? "50%" : "100%" }}
            />
          </div>
        </div>
      </div>

      <div className="p-4 flex-1">
        {step === 1 ? (
          <form
            onSubmit={handleNextStep}
            className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3.5"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jenis Surat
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
                Nama Lengkap
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:border-[#122E53]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                NIK (16 Digit)
              </label>
              <input
                type="text"
                maxLength={16}
                value={nik}
                onChange={(e) => setNik(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:border-[#122E53]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Keperluan / Alasan Pengajuan
              </label>
              <textarea
                rows={3}
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Contoh: Pengajuan modal usaha mikro atau administrasi sekolah"
                required
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:border-[#122E53]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-[#122E53] hover:bg-[#1B3D68] text-white text-xs font-bold rounded-full flex items-center justify-center gap-2"
            >
              Selanjutnya
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 text-center">
              <div className="w-28 h-24 rounded-2xl overflow-hidden mx-auto mb-3 flex items-center justify-center">
                <img
                  src="/images/ktp-upload.jpg"
                  alt="Unggah KTP atau KK"
                  className="w-full h-full object-contain"
                />
              </div>
              <p className="text-xs font-bold text-slate-900">
                Unggah KTP / Kartu Keluarga
              </p>
              <p className="text-[11px] text-slate-500 mt-1 mb-4">
                Format JPG, PNG, atau PDF (maks. 5MB)
              </p>
              <label className="inline-block px-5 py-2.5 bg-[#122E53] text-white text-xs font-semibold rounded-xl cursor-pointer">
                {file ? "Ganti Berkas" : "Pilih Berkas"}
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </label>
              {file && (
                <p className="text-[11px] font-medium text-emerald-700 mt-2">
                  Terpilih: {file.name}
                </p>
              )}
            </div>

            {submissionError && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
              >
                {submissionError}
                {pendingLetter &&
                  " Pengajuan belum dinyatakan berhasil; silakan coba kirim lagi."}
              </p>
            )}

            <div className="bg-[#F1F5F9] border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
              <h3 className="font-bold text-slate-900 mb-1">Konfirmasi Data</h3>
              <div className="flex justify-between">
                <span className="text-slate-500">Jenis Surat</span>
                <span className="font-semibold text-slate-900 text-right">
                  {selectedCatName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Nama</span>
                <span className="font-semibold text-slate-900">{fullName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">NIK</span>
                <span className="font-semibold text-slate-900">{nik}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Keperluan</span>
                <span className="font-semibold text-slate-900 text-right">
                  {purpose}
                </span>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-3 border border-slate-200 bg-white text-slate-700 text-xs font-bold rounded-full"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="flex-1 py-3 bg-[#122E53] hover:bg-[#1B3D68] text-white text-xs font-bold rounded-full flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                Kirim Pengajuan
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AjukanSuratPage() {
  return (
    <Suspense fallback={<div className="p-5 text-xs">Memuat formulir...</div>}>
      <AjukanSuratContent />
    </Suspense>
  );
}
