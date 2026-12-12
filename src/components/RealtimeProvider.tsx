"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { createClient } from "@/lib/supabase/client";
import { useToastStore } from "@/store/cart-store";

const RealtimeContext = createContext<Record<string, number>>({});

export function useRealtimeRevision(...tables: string[]) {
  const revisions = useContext(RealtimeContext);
  return tables.map((table) => `${table}:${revisions[table] ?? 0}`).join("|");
}

export function RealtimeProvider({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [revisions, setRevisions] = useState<Record<string, number>>({});
  const showToast = useToastStore((state) => state.showToast);
  const hasShownConnectionError = useRef(false);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("public-data-live-updates")
      .on(
        "postgres_changes",
        { event: "*", schema: "public" },
        (payload) => {
          setRevisions((current) => ({
            ...current,
            [payload.table]: (current[payload.table] ?? 0) + 1,
          }));
        }
      )
      .subscribe((status, error) => {
        if (status === "SUBSCRIBED") {
          hasShownConnectionError.current = false;
        } else if (
          (status === "CHANNEL_ERROR" || status === "TIMED_OUT") &&
          !hasShownConnectionError.current
        ) {
          hasShownConnectionError.current = true;
          console.error("Supabase Realtime connection failed", error);
          showToast(
            "Pembaruan otomatis tidak tersedia. Periksa konfigurasi Realtime Supabase.",
            "error"
          );
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [showToast]);

  return (
    <RealtimeContext.Provider value={revisions}>
      {children}
    </RealtimeContext.Provider>
  );
}
