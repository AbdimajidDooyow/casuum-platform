"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/supabase/database.types";
import type { Locale } from "@/i18n/locale";
import s from "@/components/event-book.module.css";

export function EventUpdates({ id, lang }: { id: string; lang: Locale }) {
  const router = useRouter(),
    [offline, setOffline] = useState(false);
  useEffect(() => {
    const db = createBrowserClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    );
    let live = false,
      disposed = false,
      timer: ReturnType<typeof setTimeout> | undefined;
    function refresh() {
      if (disposed || timer || !navigator.onLine || document.visibilityState !== "visible") return;
      timer = setTimeout(() => {
        timer = undefined;
        if (document.visibilityState === "visible" && navigator.onLine) router.refresh();
      }, 450);
    }
    function connection() {
      if (disposed) return;
      setOffline(!navigator.onLine || !live);
      if (navigator.onLine) refresh();
    }
    function focus() {
      if (document.visibilityState === "visible") refresh();
    }
    let channel: ReturnType<typeof db.channel> | undefined;
    async function connect() {
      try {
        await db.realtime.setAuth();
        if (disposed) return;
        channel = db
          .channel("event-updates-" + id)
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "event_updates", filter: "event_id=eq." + id },
            refresh,
          )
          .subscribe((status) => {
            if (disposed) return;
            live = status === "SUBSCRIBED";
            setOffline(!live || !navigator.onLine);
            if (live) refresh();
          });
      } catch {
        if (!disposed) setOffline(true);
      }
    }
    void connect();
    const interval = setInterval(() => {
      if (!live && document.visibilityState === "visible") refresh();
    }, 15000);
    window.addEventListener("online", connection);
    window.addEventListener("offline", connection);
    document.addEventListener("visibilitychange", focus);
    return () => {
      disposed = true;
      clearTimeout(timer);
      clearInterval(interval);
      if (channel) void db.removeChannel(channel);
      window.removeEventListener("online", connection);
      window.removeEventListener("offline", connection);
      document.removeEventListener("visibilitychange", focus);
    };
  }, [id, router]);
  return offline ? (
    <p className={s.muted} role="status">
      {lang === "so" ? "Wararka tooska ah waa hakad." : "Live updates paused."}{" "}
      <button className={s.quiet} onClick={() => router.refresh()}>
        {lang === "so" ? "Cusbooneysii" : "Refresh"}
      </button>
    </p>
  ) : null;
}
