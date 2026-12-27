/**
 * Accessibility-menu settings (per device, kept in localStorage).
 * Applied as classes / font-size on <html>; the CSS for each class lives in app/globals.css.
 */
export type Contrast = "normal" | "high" | "gray";
export type A11ySettings = {
  text: number; // root font size in %, one of TEXT_STEPS
  contrast: Contrast;
  links: boolean; // highlight links and buttons
  font: boolean; // readable font
  spacing: boolean; // wider line / letter / word spacing (WCAG 1.4.12)
  motion: boolean; // stop animations
  focus: boolean; // strong keyboard focus outline
  cursor: boolean; // big mouse cursor
};

export const TEXT_STEPS = [87.5, 100, 112.5, 125, 150, 175, 200];
export const A11Y_KEY = "pinkas-a11y";
export const DEFAULT_A11Y: A11ySettings = {
  text: 100,
  contrast: "normal",
  links: false,
  font: false,
  spacing: false,
  motion: false,
  focus: false,
  cursor: false,
};

/**
 * Applies settings to <html>. Must stay self-contained (no outside references):
 * it is also inlined into a <head> script so saved settings apply before the first paint.
 */
export function applyA11y(s: A11ySettings) {
  const root = document.documentElement;
  root.style.fontSize = s.text && s.text !== 100 ? s.text + "%" : "";
  const flags: Record<string, boolean> = {
    "a11y-contrast-high": s.contrast === "high",
    "a11y-contrast-gray": s.contrast === "gray",
    "a11y-links": s.links,
    "a11y-font": s.font,
    "a11y-spacing": s.spacing,
    "a11y-no-motion": s.motion,
    "a11y-focus": s.focus,
    "a11y-cursor": s.cursor,
  };
  for (const k in flags) root.classList.toggle(k, !!flags[k]);
}

export function loadA11y(): A11ySettings {
  try {
    const raw = JSON.parse(localStorage.getItem(A11Y_KEY) || "null") as Partial<A11ySettings> | null;
    if (!raw || typeof raw !== "object") return DEFAULT_A11Y;
    const s = { ...DEFAULT_A11Y };
    if (TEXT_STEPS.includes(raw.text as number)) s.text = raw.text!;
    if (raw.contrast === "high" || raw.contrast === "gray") s.contrast = raw.contrast;
    for (const k of ["links", "font", "spacing", "motion", "focus", "cursor"] as const) s[k] = raw[k] === true;
    return s;
  } catch {
    return DEFAULT_A11Y;
  }
}

export function saveA11y(s: A11ySettings) {
  try {
    localStorage.setItem(A11Y_KEY, JSON.stringify(s));
  } catch {
    // private mode / storage blocked: settings still apply for this visit
  }
}

/** Inline <head> script: applies saved settings before React loads. */
export const A11Y_BOOT_SCRIPT = `(function(){try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(
  A11Y_KEY,
)}));if(s&&typeof s==="object")(${applyA11y.toString()})(s)}catch(e){}})();`;
