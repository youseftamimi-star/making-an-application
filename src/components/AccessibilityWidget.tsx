"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

// Floating accessibility menu (IS 5568 / WCAG 2.0 AA helpers). Settings are per-device, saved in
// localStorage, and applied as classes on <html> — see the `a11y-*` rules in app/globals.css.

type Settings = {
  fontStep: number; // 0 = normal, each step +12.5%
  contrast: boolean;
  grayscale: boolean;
  links: boolean;
  readable: boolean;
  noMotion: boolean;
  bigCursor: boolean;
};

const DEFAULTS: Settings = {
  fontStep: 0,
  contrast: false,
  grayscale: false,
  links: false,
  readable: false,
  noMotion: false,
  bigCursor: false,
};
const MAX_FONT_STEP = 4;
const STORAGE_KEY = "pinkas_a11y";

const TOGGLES: { key: Exclude<keyof Settings, "fontStep">; label: string; icon: string }[] = [
  { key: "contrast", label: "ניגודיות גבוהה", icon: "◐" },
  { key: "grayscale", label: "גווני אפור", icon: "▤" },
  { key: "links", label: "הדגשת קישורים וכפתורים", icon: "🔗" },
  { key: "readable", label: "גופן קריא", icon: "Aa" },
  { key: "noMotion", label: "עצירת אנימציות", icon: "⏸" },
  { key: "bigCursor", label: "סמן עכבר גדול", icon: "➤" },
];

function load(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {}
  return DEFAULTS;
}

function apply(s: Settings) {
  const root = document.documentElement;
  root.style.fontSize = s.fontStep ? `${100 + s.fontStep * 12.5}%` : "";
  for (const t of TOGGLES) root.classList.toggle(`a11y-${t.key}`, s[t.key]);
}

export function AccessibilityWidget() {
  const [open, setOpen] = useState(false);
  const [s, setS] = useState<Settings>(DEFAULTS);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const saved = load();
    setS(saved);
    apply(saved);
  }, []);

  function update(next: Settings) {
    setS(next);
    apply(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }

  // Escape closes the panel and returns focus to the button; focus moves into the panel on open.
  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isDefault = JSON.stringify(s) === JSON.stringify(DEFAULTS);

  return (
    <div className="a11y-widget fixed bottom-4 start-4 z-[45]">
      {open && (
        <div
          ref={panelRef}
          id="a11y-panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby="a11y-title"
          className="mb-3 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-xl"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 id="a11y-title" className="text-lg font-bold">
              תפריט נגישות
            </h2>
            <button
              type="button"
              aria-label="סגירת תפריט הנגישות"
              className="rounded-lg px-2 py-1 text-xl leading-none hover:bg-slate-100"
              onClick={() => {
                setOpen(false);
                buttonRef.current?.focus();
              }}
            >
              ×
            </button>
          </div>

          <div className="mb-3 rounded-xl bg-slate-50 p-2">
            <p id="a11y-font-label" className="mb-2 text-sm font-medium">
              גודל טקסט
            </p>
            <div className="flex items-center gap-2" role="group" aria-labelledby="a11y-font-label">
              <button
                type="button"
                aria-label="הקטנת טקסט"
                disabled={s.fontStep <= 0}
                className="flex-1 rounded-lg border border-slate-300 bg-white py-2 font-bold disabled:opacity-40"
                onClick={() => update({ ...s, fontStep: s.fontStep - 1 })}
              >
                א−
              </button>
              <span className="w-14 text-center text-sm tabular-nums" aria-live="polite" dir="ltr">
                {100 + s.fontStep * 12.5}%
              </span>
              <button
                type="button"
                aria-label="הגדלת טקסט"
                disabled={s.fontStep >= MAX_FONT_STEP}
                className="flex-1 rounded-lg border border-slate-300 bg-white py-2 text-lg font-bold disabled:opacity-40"
                onClick={() => update({ ...s, fontStep: s.fontStep + 1 })}
              >
                א+
              </button>
            </div>
          </div>

          <ul className="grid grid-cols-2 gap-2">
            {TOGGLES.map((t) => (
              <li key={t.key}>
                <button
                  type="button"
                  aria-pressed={s[t.key]}
                  className={`flex h-full w-full flex-col items-center gap-1 rounded-xl border p-2 text-center text-sm ${
                    s[t.key] ? "border-blue-700 bg-blue-700 text-white" : "border-slate-300 bg-white hover:bg-slate-50"
                  }`}
                  onClick={() => update({ ...s, [t.key]: !s[t.key] })}
                >
                  <span aria-hidden="true" className="text-xl">
                    {t.icon}
                  </span>
                  {t.label}
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-3 flex items-center justify-between gap-2 text-sm">
            <button
              type="button"
              disabled={isDefault}
              className="rounded-lg px-3 py-2 font-medium text-blue-800 underline disabled:text-slate-400 disabled:no-underline"
              onClick={() => update(DEFAULTS)}
            >
              איפוס הגדרות
            </button>
            <Link href="/accessibility" className="rounded-lg px-3 py-2 text-blue-800 underline" onClick={() => setOpen(false)}>
              הצהרת נגישות
            </Link>
          </div>
        </div>
      )}

      <button
        ref={buttonRef}
        type="button"
        aria-label="תפריט נגישות"
        aria-expanded={open}
        aria-controls="a11y-panel"
        title="תפריט נגישות"
        className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-700 text-white shadow-lg ring-4 ring-white hover:bg-blue-800"
        onClick={() => setOpen((o) => !o)}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-8 w-8" fill="currentColor">
          <circle cx="12" cy="4" r="2" />
          <path d="M19 9.5c0-.6-.5-1-1.1-1-1.9.3-3.9.5-5.9.5s-4-.2-5.9-.5c-.6 0-1.1.4-1.1 1 0 .5.4.9.9 1 1.4.2 2.8.4 4.1.5v3.2l-1.9 6.4c-.2.6.2 1.2.8 1.3.5.1 1-.2 1.2-.7L12 15.5l1.9 5.7c.2.5.7.8 1.2.7.6-.1 1-.7.8-1.3L14 14.2V11c1.3-.1 2.7-.3 4.1-.5.5-.1.9-.5.9-1z" />
        </svg>
      </button>
    </div>
  );
}
