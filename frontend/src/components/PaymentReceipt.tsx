"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { getReceipt, setReceipt, subscribeReceipt, whatsappUrl } from "@/lib/receipt";

const SHOW_MS = 15_000;

/** Optional "send on WhatsApp" bar after a payment. It never blocks the register and closes by itself. */
export function PaymentReceipt() {
  const r = useSyncExternalStore(subscribeReceipt, getReceipt, () => null);
  const [held, setHeld] = useState(false); // don't close while someone is pointing at it or has it focused
  useEffect(() => {
    if (!r || held) return;
    const t = setTimeout(() => setReceipt(null), SHOW_MS);
    return () => clearTimeout(t);
  }, [r, held]);
  const url = r && whatsappUrl(r);
  if (!r || !url) return null;
  return (
    <section
      aria-label="אישור תשלום"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className="fixed inset-x-4 bottom-24 z-30 mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-4 shadow-xl"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-lg font-semibold" role="status">
          ✅ התשלום נרשם · {r.name}
        </p>
        <button onClick={() => setReceipt(null)} aria-label="סגירה" className="rounded-lg px-3 py-1 text-xl text-slate-600 hover:bg-slate-100">
          ✕
        </button>
      </div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => setTimeout(() => setReceipt(null), 300)}
        className="block rounded-xl bg-emerald-700 px-5 py-4 text-center text-xl font-semibold text-white active:bg-emerald-800"
      >
        💬 שליחה בוואטסאפ
      </a>
    </section>
  );
}
