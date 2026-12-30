/** Customer account statement: rows oldest first with a running balance, and the CSV export for Excel. */
export type HistoryItem = {
  id: string;
  type: "debt" | "payment";
  amount: number; // agorot
  status: "active" | "cancelled";
  createdAt: string;
};
/** `balance` is null for a cancelled row: it doesn't count. */
export type StatementRow = HistoryItem & { balance: number | null };

/** GET /api/customers/[id] returns at most this many transactions. */
export const HISTORY_LIMIT = 200;

const day = new Intl.DateTimeFormat("he-IL", { day: "2-digit", month: "2-digit", year: "2-digit" });
export const formatDay = (d: string) => day.format(new Date(d));
export const typeLabel = (t: HistoryItem["type"]) => (t === "debt" ? "חוב" : "תשלום");

/**
 * Works back from the current balance, counting active rows only. The stored `balanceAfter` can't be used: it is not
 * rewritten when an older transaction is cancelled, so the last row might not match the current balance.
 */
export function statementRows(newestFirst: HistoryItem[], currentBalance: number): StatementRow[] {
  let balance = currentBalance;
  const rows = newestFirst.map((t) => {
    if (t.status === "cancelled") return { ...t, balance: null };
    const row = { ...t, balance };
    balance -= t.type === "debt" ? t.amount : -t.amount;
    return row;
  });
  return rows.reverse();
}

export function statementCsv(rows: StatementRow[]): string {
  const money = (agorot: number) => (agorot / 100).toFixed(2);
  const lines = rows.map((t) =>
    [
      formatDay(t.createdAt),
      typeLabel(t.type),
      (t.type === "debt" ? "" : "-") + money(t.amount),
      t.balance === null ? "" : money(t.balance),
      t.status === "cancelled" ? "בוטל" : "",
    ].join(","),
  );
  // the BOM makes Excel read the Hebrew as UTF-8
  return "\uFEFF" + ["תאריך,פעולה,סכום,יתרה,הערה", ...lines].join("\r\n") + "\r\n";
}
