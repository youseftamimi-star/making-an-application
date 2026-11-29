import Link from "next/link";

/** International accessibility symbol (a figure with open arms in a circle). Decorative: the link carries the label. */
export function AccessibilityIcon({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <circle cx="12" cy="12" r="10.5" />
      <circle cx="12" cy="6.6" r="1.6" fill="currentColor" stroke="none" />
      <path d="M6.8 9.4 12 10.4l5.2-1" />
      <path d="M12 10.4v4" />
      <path d="m12 14.4-2.6 4.4M12 14.4l2.6 4.4" />
    </svg>
  );
}

/** Round button with the symbol, linking to the accessibility statement. */
export function AccessibilityButton({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/accessibility"
      aria-label="נגישות – הצהרת נגישות"
      title="נגישות"
      className={`inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-700 text-white hover:bg-blue-800 ${className}`}
    >
      <AccessibilityIcon />
    </Link>
  );
}
