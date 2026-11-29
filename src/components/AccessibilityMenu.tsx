"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AccessibilityIcon } from "./AccessibilityIcon";

// Floating accessibility menu (bottom right). Options are grouped by need: vision, blind, hearing, motion/cognitive.
// Settings are per device (localStorage) and applied as classes on <html>; CSS lives in globals.css under "a11y-".
// This complements, and does not replace, the built-in accessibility of the components (IS 5568).

type Toggle =
  | "contrast"
  | "invert"
  | "gray"
  | "readable"
  | "spacing"
  | "cursor"
  | "links"
  | "speak"
  | "longmsg"
  | "noanim";
type Settings = { scale: number; on: Partial<Record<Toggle, boolean>> };

const KEY = "pinkas:a11y";
const SCALES = [100, 115, 130, 150];
const DEFAULTS: Settings = { scale: 100, on: {} };

function load(): Settings {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null");
    return s && typeof s.scale === "number" ? s : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

function apply(s: Settings) {
  const html = document.documentElement;
  html.style.fontSize = s.scale === 100 ? "" : `${s.scale}%`;
  for (const k of ["contrast", "invert", "gray", "readable", "spacing", "cursor", "links", "longmsg", "noanim"] as const) {
    html.classList.toggle(`a11y-${k}`, !!s.on[k]);
  }
  const filters = [s.on.invert && "invert(1) hue-rotate(180deg)", s.on.gray && "grayscale(1)"].filter(Boolean);
  html.style.filter = filters.join(" ");
}

/** Read text aloud in Hebrew. Elements inside [data-no-speak] (the PIN pad) are never read, so a PIN isn't spoken. */
function speak(el: Element | null) {
  if (!el || !("speechSynthesis" in window)) return;
  const target = el.closest("button, a, label, input, h1, h2, h3, p, li, td, span, div") ?? el;
  if (target.closest("[data-no-speak], #a11y-menu")) return;
  const text = (
    target.getAttribute("aria-label") ||
    (target instanceof HTMLInputElement ? target.labels?.[0]?.textContent || target.placeholder : "") ||
    (target as HTMLElement).innerText ||
    ""
  )
    .trim()
    .slice(0, 400);
  if (!text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "he-IL";
  speechSynthesis.speak(u);
}

export function AccessibilityMenu() {
  const [open, setOpen] = useState(false);
  const [s, setS] = useState<Settings>(DEFAULTS);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const loaded = load();
    setS(loaded);
    apply(loaded);
  }, []);

  const update = useCallback((next: Settings) => {
    setS(next);
    apply(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage blocked: settings last for this visit only */
    }
  }, []);

  // Text-to-speech: read what is clicked or focused.
  useEffect(() => {
    if (!s.on.speak) return;
    const onEvent = (e: Event) => speak(e.target as Element);
    document.addEventListener("click", onEvent, true);
    document.addEventListener("focusin", onEvent, true);
    return () => {
      document.removeEventListener("click", onEvent, true);
      document.removeEventListener("focusin", onEvent, true);
      if ("speechSynthesis" in window) speechSynthesis.cancel();
    };
  }, [s.on.speak]);

  // Focus the panel on open; Escape closes and returns focus to the button.
  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [open]);

  const toggle = (k: Toggle) => update({ ...s, on: { ...s.on, [k]: !s.on[k] } });
  const idx = SCALES.indexOf(s.scale);
  const active = s.scale !== 100 || Object.values(s.on).some(Boolean);

  const opt = (k: Toggle, label: string, hint?: string) => (
    <OptButton pressed={!!s.on[k]} onClick={() => toggle(k)} label={label} hint={hint} />
  );

  return (
    <div id="a11y-menu" className="a11y-keep">
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls="a11y-panel"
        aria-label="תפריט נגישות"
        title="נגישות"
        onClick={() => setOpen(!open)}
        className="fixed bottom-4 right-4 z-[70] inline-flex size-14 items-center justify-center rounded-full bg-blue-700 text-white shadow-lg ring-4 ring-white hover:bg-blue-800"
      >
        <AccessibilityIcon size={34} />
        {active && <span aria-hidden className="absolute -top-0.5 -left-0.5 size-4 rounded-full border-2 border-white bg-emerald-500" />}
      </button>

      {open && (
        <div
          ref={panel}
          id="a11y-panel"
          role="dialog"
          aria-label="תפריט נגישות"
          className="fixed bottom-20 right-4 z-[70] max-h-[calc(100dvh-6rem)] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-2xl"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <AccessibilityIcon size={22} /> תפריט נגישות
            </h2>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                trigger.current?.focus();
              }}
              aria-label="סגירת תפריט הנגישות"
              className="rounded-lg px-2 py-1 text-xl leading-none hover:bg-slate-100"
            >
              ✕
            </button>
          </div>

          <Group title="👁️ לקויי ראייה">
            <div className="flex items-center gap-2" role="group" aria-label="גודל טקסט">
              <button
                type="button"
                disabled={idx <= 0}
                onClick={() => update({ ...s, scale: SCALES[idx - 1] })}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:opacity-40"
              >
                א- הקטנת טקסט
              </button>
              <span className="w-12 text-center text-sm tabular-nums" aria-live="polite">
                {s.scale}%
              </span>
              <button
                type="button"
                disabled={idx >= SCALES.length - 1}
                onClick={() => update({ ...s, scale: SCALES[idx + 1] })}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-base font-semibold disabled:opacity-40"
              >
                א+ הגדלת טקסט
              </button>
            </div>
            {opt("contrast", "ניגודיות גבוהה", "רקע שחור, טקסט לבן וצהוב")}
            {opt("invert", "היפוך צבעים")}
            {opt("gray", "גווני אפור", "לעיוורון צבעים")}
            {opt("readable", "גופן קריא")}
            {opt("spacing", "ריווח שורות ואותיות")}
            {opt("cursor", "סמן עכבר גדול")}
          </Group>

          <Group title="🦯 עיוורים">
            {opt("speak", "הקראת טקסט בקול", "לחיצה או מעבר ב-Tab מקריאים את הרכיב. הקוד הסודי לא מוקרא.")}
            <p className="text-xs text-slate-600">
              המערכת מותאמת לקוראי מסך (NVDA, VoiceOver) ולהפעלה מלאה במקלדת: Tab למעבר, Enter להפעלה.
            </p>
          </Group>

          <Group title="🦻 חירשים וכבדי שמיעה">
            {opt("longmsg", "הודעות אישור ארוכות", "הודעת „נרשם“ נשארת על המסך 4 שניות במקום שנייה")}
            <p className="text-xs text-slate-600">כל הודעה ואישור מוצגים בטקסט. המערכת לא מסתמכת על צליל.</p>
          </Group>

          <Group title="🧠 קשב, תנועה והתמצאות">
            {opt("noanim", "עצירת אנימציות")}
            {opt("links", "הדגשת קישורים וכפתורים")}
          </Group>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200 pt-3">
            <button
              type="button"
              onClick={() => update(DEFAULTS)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50"
            >
              איפוס ההגדרות
            </button>
            <Link href="/accessibility" onClick={() => setOpen(false)} className="text-sm font-semibold text-blue-800 underline">
              הצהרת נגישות
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

function OptButton({ pressed, onClick, label, hint }: { pressed: boolean; onClick: () => void; label: string; hint?: string }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-start text-sm ${
        pressed ? "border-blue-700 bg-blue-50 font-semibold text-blue-900" : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
      }`}
    >
      <span>
        {label}
        {hint && <span className="block text-xs font-normal text-slate-600">{hint}</span>}
      </span>
      <span aria-hidden className={`size-4 shrink-0 rounded-full border-2 ${pressed ? "border-blue-700 bg-blue-700" : "border-slate-400"}`} />
    </button>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-3 space-y-2">
      <h3 className="text-sm font-bold text-slate-700">{title}</h3>
      {children}
    </section>
  );
}
