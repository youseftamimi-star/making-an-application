import { formatAgorot } from "./money";
import { normalizePhone } from "./format";

/** The last payment on this device, offered as a WhatsApp message on the register screen. Kept in memory only. */
export type Receipt = { name: string; phone: string; amount: number; balanceAfter: number; storeName: string };

let current: Receipt | null = null;
const listeners = new Set<() => void>();
export const getReceipt = () => current;
export function setReceipt(r: Receipt | null) {
  current = r;
  listeners.forEach((l) => l());
}
export function subscribeReceipt(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

/** "050-123-4567" -> "972501234567". Null for a number that can't have WhatsApp (not an Israeli mobile). */
export function whatsappNumber(phone: string): string | null {
  const m = normalizePhone(phone).match(/^(?:972|0)(5\d{8})$/);
  return m && `972${m[1]}`;
}

export function receiptText(r: Receipt) {
  // formatAgorot adds invisible direction marks; plain text is safer in a chat.
  const money = (a: number) => formatAgorot(a).replace(/[\u200e\u200f]/g, "").replace(/\u00a0/g, " ");
  const left = r.balanceAfter > 0 ? `נשאר ${money(r.balanceAfter)}` : "אין יותר חוב";
  return `שלום ${r.name},\nשילמת ${money(r.amount)}, ${left}.\nתודה, ${r.storeName}`;
}

/** Opens WhatsApp on the customer's chat with the message typed in. The seller still has to press send. */
export function whatsappUrl(r: Receipt): string | null {
  const n = whatsappNumber(r.phone);
  return n && `https://wa.me/${n}?text=${encodeURIComponent(receiptText(r))}`;
}
