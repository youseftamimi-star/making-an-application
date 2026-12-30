"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api, type Me } from "@/lib/client";
import { MeContext } from "@/components/useMe";
import { useEffect, useState } from "react";
import { isSoundOn, playChaChing, setSoundOn } from "@/lib/sound";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<Me>("/api/me"), staleTime: 60_000 });

  if (me.isPending) return <div className="p-8 text-center text-slate-500">טוען…</div>;
  if (me.isError || !me.data) {
    return (
      <div className="p-8 text-center">
        <p className="mb-4 text-slate-600">אין חיבור לשרת.</p>
        <button className="rounded-xl bg-slate-900 px-4 py-2 text-white" onClick={() => me.refetch()}>
          נסו שוב
        </button>
      </div>
    );
  }
  const u = me.data;
  const nav = [
    { href: "/", label: "קופה" },
    { href: "/recent", label: "עסקאות אחרונות" },
    ...(u.role === "owner" ? [{ href: "/fund", label: "עזרה בסתר" }, { href: "/admin", label: "ניהול" }] : []),
  ];

  return (
    <MeContext.Provider value={u}>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-2 gap-y-1 px-4 py-2">
          <span className="min-w-0 flex-1 truncate font-bold md:me-3 md:flex-none">{u.storeName}</span>
          {/* on narrow screens the links get their own row, so none is cut off */}
          <nav className="order-last flex basis-full flex-wrap gap-1 md:order-none md:flex-1 md:basis-0">
            {nav.map((n) => {
              const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={`flex-auto whitespace-nowrap rounded-lg px-2 py-2 text-center md:flex-none md:px-3 ${active ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"}`}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <span className="hidden text-sm text-slate-500 sm:inline">
            {u.name} · {u.role === "owner" ? "בעלים" : "עובד"}
          </span>
          <SoundToggle />
          <button
            className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
            onClick={async () => {
              await api("/api/auth/logout", { method: "POST" });
              router.replace("/login");
            }}
          >
            יציאה
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-4">{children}</main>
    </MeContext.Provider>
  );
}

/** Per-device mute for the payment "cha-ching". */
function SoundToggle() {
  const [on, setOn] = useState(true);
  useEffect(() => setOn(isSoundOn()), []);
  return (
    <button
      className="rounded-lg px-2 py-2 text-lg hover:bg-slate-100"
      aria-label={on ? "השתקת צליל תשלום" : "הפעלת צליל תשלום"}
      title={on ? "השתקת צליל תשלום" : "הפעלת צליל תשלום"}
      onClick={() => {
        setSoundOn(!on);
        setOn(!on);
        if (!on) playChaChing();
      }}
    >
      {on ? "🔊" : "🔇"}
    </button>
  );
}
