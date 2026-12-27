// Business constants and helpers used by the ledger.
// CANCEL_WINDOW_MS and normalizePhone also exist in frontend/src/lib/format.ts: keep them in sync.

/** Keep digits only, e.g. "050-123 4567" -> "0501234567". */
export function normalizePhone(p: string) {
  return p.replace(/\D/g, "");
}

export const CANCEL_WINDOW_MS = 15 * 60 * 1000;
export const MAX_PIN_ATTEMPTS = 5;
export const PIN_LOCK_MS = 5 * 60 * 1000;
