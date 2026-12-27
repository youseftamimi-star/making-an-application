"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  applyA11y,
  DEFAULT_A11Y,
  loadA11y,
  saveA11y,
  TEXT_STEPS,
  type A11ySettings,
  type Contrast,
} from "@/lib/a11y";

const TOGGLES: { key: "links" | "font" | "spacing" | "motion" | "focus" | "cursor"; label: string }[] = [
  { key: "links", label: "הדגשת קישורים וכפתורים" },
  { key: "font", label: "גופן קריא" },
  { key: "spacing", label: "ריווח טקסט" },
  { key: "motion", label: "עצירת אנימציות" },
  { key: "focus", label: "הדגשת מיקוד מקלדת" },
  { key: "cursor", label: "סמן עכבר גדול" },
];

const CONTRASTS: { value: Contrast; label: string }[] = [
  { value: "normal", label: "רגילה" },
  { value: "high", label: "ניגודיות גבוהה" },
  { value: "gray", label: "גווני אפור" },
];

/** Fixed accessibility button (bottom corner, every page) and its settings panel. */
export function AccessibilityMenu() {
  const [open, setOpen] = useState(false);
  const [s, setS] = useState<A11ySettings>(DEFAULT_A11Y);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const panelId = useId();

  useEffect(() => {
    const saved = loadA11y();
    setS(saved);
    applyA11y(saved);
  }, []);

  function update(patch: Partial<A11ySettings>) {
    const next = { ...s, ...patch };
    setS(next);
    applyA11y(next);
    saveA11y(next);
  }

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  // focus the panel when it opens; Escape or a click outside closes it
  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !buttonRef.current?.contains(t)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const step = TEXT_STEPS.indexOf(s.text);
  const changed = JSON.stringify(s) !== JSON.stringify(DEFAULT_A11Y);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label="תפריט נגישות"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => (open ? close() : setOpen(true))}
        className="a11y-fab fixed bottom-4 start-4 z-30 flex size-14 items-center justify-center rounded-full bg-slate-900 text-white shadow-lg ring-4 ring-white active:bg-slate-700"
      >
        <AccessibilityIcon />
        {changed && <span className="absolute -top-0.5 -end-0.5 size-3.5 rounded-full bg-amber-400 ring-2 ring-white" aria-hidden />}
      </button>

      {open && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-labelledby={titleId}
          tabIndex={-1}
          className="a11y-panel fixed inset-x-0 bottom-0 z-30 max-h-[85dvh] overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-4 shadow-2xl outline-none sm:inset-x-auto sm:start-4 sm:bottom-20 sm:max-h-[calc(100dvh-6rem)] sm:w-96 sm:rounded-2xl"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 id={titleId} className="text-xl font-bold">
              תפריט נגישות
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label="סגירת תפריט הנגישות"
              className="flex size-10 items-center justify-center rounded-full text-2xl text-slate-600 hover:bg-slate-100"
            >
              <span aria-hidden>×</span>
            </button>
          </div>

          <Section title="גודל טקסט">
            <div className="flex items-center gap-2">
              <PanelButton label="הקטנת טקסט" disabled={step <= 0} onClick={() => update({ text: TEXT_STEPS[step - 1] })}>
                <span aria-hidden className="text-base">א−</span>
              </PanelButton>
              <output aria-live="polite" className="flex-1 text-center text-lg font-semibold tabular-nums" dir="ltr">
                {s.text}%
              </output>
              <PanelButton
                label="הגדלת טקסט"
                disabled={step >= TEXT_STEPS.length - 1}
                onClick={() => update({ text: TEXT_STEPS[step + 1] })}
              >
                <span aria-hidden className="text-xl">א+</span>
              </PanelButton>
            </div>
          </Section>

          <Section title="ניגודיות וצבעים">
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="ניגודיות וצבעים">
              {CONTRASTS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  aria-pressed={s.contrast === c.value}
                  onClick={() => update({ contrast: c.value })}
                  className={`min-h-12 rounded-xl border-2 px-2 py-2 text-sm font-medium ${
                    s.contrast === c.value ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-800"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </Section>

          <Section title="התאמות נוספות">
            <div className="grid grid-cols-2 gap-2">
              {TOGGLES.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  aria-pressed={s[t.key]}
                  onClick={() => update({ [t.key]: !s[t.key] })}
                  className={`flex min-h-12 items-center gap-2 rounded-xl border-2 px-3 py-2 text-start text-sm font-medium ${
                    s[t.key] ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-800"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`flex size-5 shrink-0 items-center justify-center rounded border-2 text-xs ${
                      s[t.key] ? "border-white" : "border-slate-400"
                    }`}
                  >
                    {s[t.key] ? "✓" : ""}
                  </span>
                  {t.label}
                </button>
              ))}
            </div>
          </Section>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-200 pt-3">
            <button
              type="button"
              onClick={() => update(DEFAULT_A11Y)}
              disabled={!changed}
              className="rounded-xl border border-slate-300 px-4 py-2 font-medium text-slate-800 disabled:opacity-50"
            >
              איפוס הגדרות
            </button>
            <Link href="/accessibility" onClick={() => setOpen(false)} className="px-2 py-2 font-medium text-slate-900 underline underline-offset-4">
              הצהרת נגישות
            </Link>
          </div>
        </div>
      )}
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-3">
      <h3 className="mb-2 text-sm font-semibold text-slate-500">{title}</h3>
      {children}
    </section>
  );
}

function PanelButton({
  label,
  children,
  ...props
}: { label: string; children: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      {...props}
      className="flex size-12 items-center justify-center rounded-xl border-2 border-slate-200 bg-white font-bold text-slate-900 disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function AccessibilityIcon() {
  return (
    <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden>
      <circle cx="12" cy="4" r="2" />
      <path d="M19.5 7.5c-2.4.6-4.9 1-7.5 1s-5.1-.4-7.5-1l-.5 2c1.9.5 3.9.8 6 1V13l-2.2 7.6 1.9.6L11.6 15h.8l1.9 6.2 1.9-.6L14 13v-2.5c2.1-.2 4.1-.5 6-1l-.5-2z" />
    </svg>
  );
}
