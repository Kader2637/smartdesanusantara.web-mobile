"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { RealtimeChannel } from "@supabase/supabase-js";
import {
  Loader2,
  MessageCircle,
  RotateCw,
  Send,
  ShieldCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime } from "@/lib/utils";
import { useToastStore } from "@/store/cart-store";
import { HeaderArtwork } from "@/components/HeaderArtwork";

interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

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
      <header className="relative isolate shrink-0 overflow-hidden rounded-b-[24px] bg-[#122E53] px-5 pb-5 pt-4 text-white">
        <HeaderArtwork variant="messages" className="right-5 top-4" />
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
              <MessageCircle className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-base font-bold">
                Chat Admin Desa
              </h1>
              <p className="mt-0.5 text-[11px] text-blue-100/80">
                Layanan konsultasi warga
              </p>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/10 px-3.5 py-3 text-[10px] leading-relaxed text-blue-50">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#78C7B5]/20 text-[#B9EBDD]">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <span>
              Pesan Anda akan diteruskan ke perangkat desa.
            </span>
          </div>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
        {loading ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-xs text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin text-[#1E4E8C]" />
            Memuat percakapan...
          </div>
        ) : chatError ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
              <MessageCircle className="h-7 w-7" />
            </div>
            <p className="mt-4 max-w-xs text-sm font-semibold text-slate-800">
              Chat belum tersedia
            </p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
              {chatError}
            </p>
            {userId ? (
              <button
                type="button"
                onClick={() => setRetryCount((count) => count + 1)}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#122E53] px-4 py-2 text-xs font-semibold text-white"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Coba lagi
              </button>
            ) : (
              <Link
                href="/login"
                className="mt-4 rounded-xl bg-[#122E53] px-4 py-2 text-xs font-semibold text-white"
              >
                Masuk
              </Link>
            )}
          </div>
        ) : messages.length === 0 ? (
          <div className="mx-auto flex h-full w-full max-w-[380px] flex-col justify-center px-1 py-4">
            <div className="relative overflow-hidden rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-[0_12px_30px_rgba(15,35,60,0.07)]">
              <div aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 bg-[#78C7B5]" />
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#EAF4F2] text-[#17436A]">
                  <MessageCircle className="h-7 w-7" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    Mulai percakapan
                  </h2>
                </div>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-slate-600">
                Tanyakan seputar surat, pasar desa, atau layanan lainnya.
                Admin desa akan membalas melalui percakapan ini.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => {
              const isMine = message.sender_id === userId;
              return (
                <div
                  key={message.id}
                  className={`flex flex-col ${
                    isMine ? "items-end" : "items-start"
                  }`}
                >
                  <span className="mb-1 px-1 text-[10px] font-medium text-slate-400">
                    {isMine ? "Anda" : "Admin Desa"}
                  </span>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      isMine
                        ? "rounded-br-md bg-[#122E53] text-white shadow-sm"
                        : "rounded-bl-md border border-slate-200 bg-white text-slate-800 shadow-sm"
                    }`}
                  >
                    {message.content}
                  </div>
                  <span className="mt-1 px-1 text-[9px] text-slate-400">
                    {formatDateTime(message.created_at)}
                  </span>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>
        )}
      </div>

      <form
        onSubmit={handleSend}
        className="flex shrink-0 items-center gap-2 border-t border-slate-200 bg-white px-4 py-3"
      >
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          disabled={loading || !!chatError || !conversationId}
          placeholder={
            loading
              ? "Menyiapkan chat..."
              : chatError
              ? "Chat belum tersedia"
              : "Tulis pesan ke Admin Desa..."
          }
          className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs outline-none transition focus:border-[#1E4E8C] focus:bg-white focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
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
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#122E53] text-white shadow-sm transition hover:bg-[#1B3D68] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {sending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </button>
      </form>
    </div>
  );
}
