"use client";

import React, { useEffect, useRef, useState } from "react";
import { Send, MessageCircle, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime } from "@/lib/utils";
import { useToastStore } from "@/store/cart-store";

export default function ChatAdminPage() {
  const showToast = useToastStore((s) => s.showToast);
  const [userId, setUserId] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let channel: any;
    const initChat = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }
      setUserId(user.id);

      // Find existing warga_admin conversation for this user
      const { data: memberships } = await supabase
        .from("conversation_members")
        .select("conversation_id, conversations(id, type)")
        .eq("user_id", user.id);

      let convId = memberships?.find(
        (m: any) => m.conversations?.type === "warga_admin"
      )?.conversation_id;

      if (!convId) {
        const { data: newConv } = await supabase
          .from("conversations")
          .insert({
            type: "warga_admin",
            subject: "Layanan Chat Warga & Admin Desa",
          })
          .select("id")
          .single();

        if (newConv) {
          convId = newConv.id;
          await supabase.from("conversation_members").insert({
            conversation_id: convId,
            user_id: user.id,
          });
        }
      }

      if (convId) {
        setConversationId(convId);
        const { data: msgs } = await supabase
          .from("messages")
          .select("*")
          .eq("conversation_id", convId)
          .order("created_at", { ascending: true });
        if (msgs) setMessages(msgs);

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
              setMessages((prev) => {
                if (prev.some((m) => m.id === payload.new.id)) return prev;
                return [...prev, payload.new];
              });
            }
          )
          .subscribe();
      }
      setLoading(false);
    };

    initChat();
    return () => {
      if (channel) {
        createClient().removeChannel(channel);
      }
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !conversationId || !userId) return;
    setSending(true);
    const content = input.trim();
    setInput("");

    const supabase = createClient();
    const { error } = await supabase.from("messages").insert({
      conversation_id: conversationId,
      sender_id: userId,
      content,
    });

    if (error) {
      showToast("Gagal mengirim pesan", "error");
      setInput(content);
    } else {
      await supabase
        .from("conversations")
        .update({ last_message: content, last_message_at: new Date().toISOString() })
        .eq("id", conversationId);
    }
    setSending(false);
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC] h-full">
      <div className="bg-[#122E53] text-white px-4 py-4 rounded-b-[20px] shrink-0">
        <h1 className="text-base font-bold">Chat Admin Desa</h1>
        <p className="text-[11px] text-blue-100/80">
          Layanan konsultasi langsung perangkat Desa Nusantara
        </p>
      </div>

      <div className="flex-1 p-4 space-y-2.5 overflow-y-auto">
        {loading ? (
          <div className="text-center text-xs text-slate-400 py-10">
            Memuat percakapan...
          </div>
        ) : messages.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center mt-6">
            <MessageCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-700">
              Mulai Percakapan
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Tanyakan seputar surat, pasar desa, atau layanan lainnya.
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const isMine = m.sender_id === userId;
            return (
              <div
                key={m.id}
                className={`flex flex-col ${
                  isMine ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                    isMine
                      ? "bg-[#122E53] text-white rounded-br-sm"
                      : "bg-white border border-slate-200 text-slate-800 rounded-bl-sm"
                  }`}
                >
                  {m.content}
                </div>
                <span className="text-[9px] text-slate-400 mt-0.5 px-1">
                  {formatDateTime(m.created_at)}
                </span>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={handleSend}
        className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tulis pesan ke Admin Desa..."
          className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#122E53]"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="w-9 h-9 rounded-xl bg-[#122E53] hover:bg-[#1B3D68] text-white flex items-center justify-center disabled:opacity-50"
        >
          {sending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </button>
      </form>
    </div>
  );
}
