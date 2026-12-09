"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { RealtimeChannel } from "@supabase/supabase-js";
import {
  ArrowUpRight,
  FileText,
  Loader2,
  Megaphone,
  MessageCircle,
  SearchCheck,
  RotateCw,
  Send,
  ShoppingBag,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime } from "@/lib/utils";
import { useToastStore } from "@/store/cart-store";

interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

const QUICK_QUESTIONS = [
  {
    title: "Urus surat",
    description: "Syarat dan cara mengajukan surat",
    prompt: "Bagaimana cara mengurus surat desa?",
    icon: FileText,
    tone: "bg-sky-50 text-sky-700",
  },
  {
    title: "Lacak surat",
    description: "Cek status pengajuan surat",
    prompt: "Bagaimana cara melacak status surat?",
    icon: SearchCheck,
    tone: "bg-violet-50 text-violet-700",
  },
  {
    title: "Adukan masalah",
    description: "Sampaikan kendala di desa",
    prompt: "Saya ingin melaporkan masalah desa",
    icon: Megaphone,
    tone: "bg-amber-50 text-amber-700",
  },
  {
    title: "Pasar Desa",
    description: "Info belanja produk lokal",
    prompt: "Bagaimana cara belanja di Pasar Desa?",
    icon: ShoppingBag,
    tone: "bg-emerald-50 text-emerald-700",
  },
];

function hasWargaAdminConversation(conversations: unknown) {
  const related = Array.isArray(conversations) ? conversations : [conversations];
  return related.some(
    (conversation) =>
      typeof conversation === "object" &&
      conversation !== null &&
      "type" in conversation &&
      conversation.type === "warga_admin"
  );
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return "Kesalahan tidak diketahui";
}

export default function ChatAdminPage() {
  const showToast = useToastStore((s) => s.showToast);
  const [userId, setUserId] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    let channel: RealtimeChannel | null = null;
    const supabase = createClient();

    const initChat = async () => {
      setLoading(true);
      setChatError(null);
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();
        if (userError) throw userError;
        if (!user) {
          setUserId(null);
          setConversationId(null);
          setChatError("Silakan masuk terlebih dahulu untuk menggunakan chat.");
          return;
        }
        if (cancelled) return;
        setUserId(user.id);

        const { data: memberships, error: membershipError } = await supabase
          .from("conversation_members")
          .select("conversation_id, conversations(id, type)")
          .eq("user_id", user.id);
        if (membershipError) throw membershipError;

        let convId = memberships?.find((membership) =>
          hasWargaAdminConversation(membership.conversations)
        )?.conversation_id;

        if (!convId) {
          const { data: newConversation, error: conversationError } =
            await supabase
              .from("conversations")
              .insert({
                type: "warga_admin",
                subject: "Layanan Chat Warga & Admin Desa",
                created_by: user.id,
              })
              .select("id")
              .single();
          if (conversationError) throw conversationError;
          if (!newConversation?.id) {
            throw new Error("Percakapan baru tidak berhasil dibuat.");
          }

          convId = newConversation.id;
          const { error: memberInsertError } = await supabase
            .from("conversation_members")
            .insert({
              conversation_id: convId,
              user_id: user.id,
            });
          if (memberInsertError) throw memberInsertError;
        }

        if (cancelled) return;
        setConversationId(convId);

        const { data: loadedMessages, error: messagesError } = await supabase
          .from("messages")
          .select("*")
          .eq("conversation_id", convId)
          .order("created_at", { ascending: true });
        if (messagesError) throw messagesError;
        if (cancelled) return;
        setMessages(loadedMessages ?? []);

        channel = supabase
          .channel(`chat-${convId}`)
          .on(
            "postgres_changes",
            {
              event: "INSERT",
              schema: "public",
              table: "messages",
              filter: `conversation_id=eq.${convId}`,
            },
            (payload) => {
              const incomingMessage = payload.new as ChatMessage;
              setMessages((previous) =>
                previous.some((message) => message.id === incomingMessage.id)
                  ? previous
                  : [...previous, incomingMessage]
              );
            }
          )
          .subscribe();
      } catch (error) {
        if (!cancelled) {
          const detail = getErrorMessage(error);
          setChatError(
            "Chat belum dapat dimuat. Periksa koneksi dan izin layanan chat."
          );
          showToast(`Gagal memuat chat: ${detail}`, "error");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void initChat();
    return () => {
      cancelled = true;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [retryCount, showToast]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (event: React.FormEvent) => {
    event.preventDefault();
    const content = input.trim();
    if (!content) return;
    if (!conversationId || !userId) {
      showToast("Chat belum siap. Coba muat ulang percakapan.", "error");
      return;
    }

    setSending(true);
    const supabase = createClient();
    try {
      const { data: sentMessage, error } = await supabase
        .from("messages")
        .insert({
          conversation_id: conversationId,
          sender_id: userId,
          content,
        })
        .select("id, conversation_id, sender_id, content, created_at")
        .single();
      if (error) throw error;
      if (!sentMessage) throw new Error("Pesan tidak menerima konfirmasi.");

      setMessages((previous) =>
        previous.some((message) => message.id === sentMessage.id)
          ? previous
          : [...previous, sentMessage]
      );
      setInput("");

      try {
        const { error: conversationError } = await supabase
          .from("conversations")
          .update({
            last_message: content,
            last_message_at: new Date().toISOString(),
          })
          .eq("id", conversationId);
        if (conversationError) {
          showToast(
            "Pesan terkirim, tetapi ringkasan percakapan gagal diperbarui.",
            "info"
          );
        }
      } catch {
        showToast(
          "Pesan terkirim, tetapi ringkasan percakapan gagal diperbarui.",
          "info"
        );
      }
    } catch (error) {
      const detail = getErrorMessage(error);
      showToast(`Pesan gagal dikirim: ${detail}`, "error");
      setInput(content);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#F4F7FB]">
      <header className="relative isolate shrink-0 overflow-hidden bg-gradient-to-br from-[#102A4C] via-[#153B63] to-[#1B5270] px-5 pb-5 pt-4 text-white">
        <div aria-hidden="true" className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-[#78C7B5]/10 blur-2xl" />
        <div aria-hidden="true" className="absolute -bottom-12 right-20 h-28 w-28 rounded-full border border-white/[0.07]" />
        <div className="relative z-10">
          <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#A6D8D0]">
            Pusat bantuan warga
          </p>
          <div className="mt-2.5 flex items-center gap-3">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[17px] bg-white/10 ring-1 ring-white/15">
              <MessageCircle className="h-[22px] w-[22px]" />
              <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-[3px] border-[#153B63] bg-[#70D6A9]" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-[17px] font-extrabold tracking-tight">Chat Admin Desa</h1>
              <p className="mt-0.5 text-[11px] text-blue-100/80">Layanan informasi dan pengaduan</p>
            </div>
            <div className="rounded-full border border-white/10 bg-white/[0.08] px-2.5 py-1.5 text-[9px] font-semibold text-[#D8F4E9]">
              ● Aktif
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-3 text-[10px] text-blue-50/90">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#9DE2CA]" />
            <span>Pesan Anda hanya diteruskan kepada perangkat desa.</span>
          </div>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto bg-[radial-gradient(ellipse_at_top,_#E8F2F4_0%,_#F4F7FB_48%,_#F4F7FB_100%)] px-4 py-5">
        {loading ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-xs text-slate-400">
            <div className="flex h-14 w-14 items-center justify-center rounded-[20px] bg-white shadow-sm ring-1 ring-slate-200/70">
              <Loader2 className="h-6 w-6 animate-spin text-[#1E4E8C]" />
            </div>
            <span className="font-medium">Menyiapkan ruang percakapan...</span>
          </div>
        ) : chatError ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-white text-rose-500 shadow-sm ring-1 ring-rose-100">
              <MessageCircle className="h-7 w-7" />
            </div>
            <p className="mt-4 max-w-xs text-base font-extrabold text-slate-900">
              Chat belum tersedia
            </p>
            <p className="mt-2 max-w-[260px] text-xs leading-relaxed text-slate-500">
              {chatError}
            </p>
            {userId ? (
              <button
                type="button"
                onClick={() => setRetryCount((count) => count + 1)}
                className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-[#122E53] px-5 py-3 text-xs font-bold text-white shadow-lg shadow-[#122E53]/15 transition hover:bg-[#1B3D68]"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Coba lagi
              </button>
            ) : (
              <Link
                href="/login"
                className="mt-5 rounded-2xl bg-[#122E53] px-5 py-3 text-xs font-bold text-white shadow-lg shadow-[#122E53]/15"
              >
                Masuk
              </Link>
            )}
          </div>
        ) : messages.length === 0 ? (
          <div className="mx-auto flex min-h-full w-full max-w-[380px] flex-col justify-center py-2">
            <div className="mb-4 px-1">
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#237A69] shadow-sm ring-1 ring-slate-200/70">
                <Sparkles className="h-4 w-4" />
              </div>
              <h2 className="text-[21px] font-extrabold leading-tight tracking-tight text-[#142C47]">
                Ada yang bisa<br />kami bantu?
              </h2>
              <p className="mt-1.5 max-w-[280px] text-[11px] leading-relaxed text-slate-500">
                Mulai dengan memilih topik di bawah, atau tulis pertanyaan Anda.
              </p>
            </div>
            <section className="rounded-[26px] border border-white bg-white/90 p-3.5 shadow-[0_16px_40px_rgba(15,35,60,0.08)] ring-1 ring-slate-200/50">
              <div className="mb-2.5 flex items-center justify-between px-1">
                <div>
                  <h3 className="text-xs font-extrabold text-slate-800">Pilih topik</h3>
                  <p className="mt-0.5 text-[9px] text-slate-400">Pertanyaan yang sering diajukan</p>
                </div>
                <span className="rounded-full bg-[#EEF6F4] px-2.5 py-1 text-[9px] font-bold text-[#3D7D70]">
                  04 topik
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {QUICK_QUESTIONS.map(({ title, description, prompt, icon: Icon, tone }) => (
                    <button
                      key={title}
                      type="button"
                      onClick={() => {
                        setInput(prompt);
                        window.requestAnimationFrame(() => inputRef.current?.focus());
                      }}
                      disabled={!conversationId}
                      className="group min-h-[102px] rounded-[19px] border border-slate-100 bg-[#F9FBFC] p-3 text-left transition hover:-translate-y-0.5 hover:border-[#B9DDD4] hover:bg-[#F2F9F7] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <span className={`mb-2.5 flex h-8 w-8 items-center justify-center rounded-xl ${tone}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-extrabold text-slate-800">{title}</span>
                        <ArrowUpRight className="h-3 w-3 shrink-0 text-slate-300 transition group-hover:text-[#237A69]" />
                      </span>
                      <span className="mt-1 block text-[9px] leading-snug text-slate-400">{description}</span>
                    </button>
                ))}
              </div>
            </section>
            <p className="mt-3 text-center text-[9px] text-slate-400">
              <ShieldCheck className="mr-1 inline h-3 w-3 text-[#4A9A82]" />
              Pertanyaan Anda akan dijawab oleh perangkat desa.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {QUICK_QUESTIONS.map(({ title, prompt, icon: Icon, tone }) => (
                <button
                  key={title}
                  type="button"
                  onClick={() => {
                    setInput(prompt);
                    window.requestAnimationFrame(() => inputRef.current?.focus());
                  }}
                  className="flex shrink-0 items-center gap-1.5 rounded-full border border-white bg-white/90 py-1.5 pl-1.5 pr-3 text-[9px] font-bold text-slate-600 shadow-sm ring-1 ring-slate-200/70 transition hover:border-[#B9DDD4] hover:text-[#17436A]"
                >
                  <span className={`flex h-6 w-6 items-center justify-center rounded-full ${tone}`}>
                    <Icon className="h-3 w-3" />
                  </span>
                  {title}
                </button>
              ))}
            </div>
            {messages.map((message) => {
              const isMine = message.sender_id === userId;
              return (
                <div key={message.id} className={`flex items-end gap-2 ${isMine ? "justify-end" : "justify-start"}`}>
                  {!isMine && (
                    <div className="mb-5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#DDEFEA] text-[9px] font-extrabold text-[#276B5D]">
                      AD
                    </div>
                  )}
                  <div className={`flex max-w-[82%] flex-col ${isMine ? "items-end" : "items-start"}`}>
                    <span className="mb-1.5 px-1 text-[9px] font-semibold text-slate-400">
                      {isMine ? "Anda" : "Admin Desa"}
                    </span>
                    <div
                      className={`px-3.5 py-2.5 text-[11px] leading-[1.65] ${
                        isMine
                          ? "rounded-[18px] rounded-br-[6px] bg-gradient-to-br from-[#173B62] to-[#122E53] text-white shadow-[0_7px_16px_rgba(18,46,83,0.16)]"
                          : "rounded-[18px] rounded-bl-[6px] border border-slate-200/70 bg-white text-slate-700 shadow-[0_4px_12px_rgba(15,35,60,0.04)]"
                      }`}
                    >
                      {message.content}
                    </div>
                    <span className="mt-1 px-1 text-[9px] text-slate-400">
                      {formatDateTime(message.created_at)}
                    </span>
                  </div>
                  {isMine && (
                    <div className="mb-5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#DCE7F3] text-[9px] font-extrabold text-[#1E4E8C]">
                      SA
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={endRef} />
          </div>
        )}
      </div>

      <form
        onSubmit={handleSend}
        className="shrink-0 border-t border-slate-200/70 bg-white px-4 pb-3 pt-2.5 shadow-[0_-8px_24px_rgba(15,35,60,0.04)]"
      >
        <div className="mx-auto mb-2 flex max-w-[380px] items-center gap-1.5 px-1 text-[9px] text-slate-400">
          <ShieldCheck className="h-3 w-3 text-[#4A9A82]" />
          <span>Chat pribadi dengan Admin Desa</span>
        </div>
        <div className="mx-auto flex max-w-[380px] items-center gap-2 rounded-[20px] border border-slate-200 bg-[#F8FAFC] p-1.5 pl-4 transition focus-within:border-[#78C7B5] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#78C7B5]/10">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            disabled={loading || !!chatError || !conversationId}
            placeholder={
              loading
                ? "Menyiapkan chat..."
                : chatError
                ? "Chat belum tersedia"
                : "Tulis pesan..."
            }
            className="min-w-0 flex-1 bg-transparent py-2.5 text-xs text-slate-800 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="submit"
            aria-label="Kirim pesan"
            disabled={
              sending ||
              loading ||
              !!chatError ||
              !conversationId ||
              !input.trim()
            }
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[15px] bg-[#153B63] text-white shadow-md shadow-[#122E53]/15 transition hover:bg-[#1B5270] disabled:cursor-not-allowed disabled:opacity-35 disabled:shadow-none"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
