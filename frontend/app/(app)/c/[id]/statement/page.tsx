"use client";
import { use } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api, errorText, type Customer } from "@/lib/client";
import { formatAgorot } from "@/lib/money";
import { formatDay, HISTORY_LIMIT, statementCsv, statementRows, typeLabel, type HistoryItem } from "@/lib/statement";
import { ErrorText } from "@/components/ui";
import { useMe } from "@/components/useMe";

type Data = { customer: Customer; history: HistoryItem[]; serverNow: string };

const actionClass =
  "rounded-xl border border-slate-300 bg-white px-4 py-3 font-medium text-slate-900 active:bg-slate-100";

/** Account statement for a customer: print / save as PDF, or download for Excel. Read-only. */
export default function StatementPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const me = useMe();
  const q = useQuery({
    queryKey: ["statement", id],
    queryFn: () => api<Data>(`/api/customers/${id}`),
    refetchInterval: 5000,
  });

  if (q.isPending) return <p className="p-8 text-center text-slate-600">טוען…</p>;
  if (q.isError) return <ErrorText>{errorText(q.error)}</ErrorText>;
  const { customer: c, history, serverNow } = q.data;
  const rows = statementRows(history, c.balance);

  function download() {
    const url = URL.createObjectURL(new Blob([statementCsv(rows)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `דף חשבון - ${c.name}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="space-y-4">
      <Link href={`/c/${id}`} className="no-print inline-block py-1 font-medium text-slate-700 underline underline-offset-4">
        חזרה לכרטיס הלקוח
      </Link>
      <section className="statement rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold">דף חשבון</h1>
            <p className="text-slate-600">
              {me.storeName} · הופק ב-<bdi>{formatDay(serverNow)}</bdi>
            </p>
          </div>
          <div className="no-print flex gap-2">
            <button type="button" className={actionClass} onClick={() => window.print()}>
              הדפסה
            </button>
            <button type="button" className={actionClass} onClick={download}>
              הורדה ל-Excel
            </button>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap justify-between gap-2 rounded-xl bg-slate-100 px-4 py-3 text-lg">
          <span>לכבוד: {c.name}</span>
          <span>
            יתרה לתשלום: <b className="tabular-nums">{formatAgorot(c.balance)}</b>
          </span>
        </div>

        {rows.length === 0 ? (
          <p className="py-6 text-center text-slate-600">אין פעולות.</p>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b-2 border-slate-300 text-slate-600">
                {["תאריך", "פעולה", "סכום", "יתרה"].map((h) => (
                  <th key={h} scope="col" className="py-2 text-start font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => {
                const cancelled = t.status === "cancelled";
                const color = cancelled ? "line-through" : t.type === "debt" ? "text-rose-700" : "text-emerald-700";
                return (
                  <tr key={t.id} className={`border-b border-slate-200 ${cancelled ? "text-slate-500" : ""}`}>
                    <td className="py-3">
                      <bdi>{formatDay(t.createdAt)}</bdi>
                    </td>
                    <td>
                      <span className={cancelled ? "line-through" : ""}>{typeLabel(t.type)}</span>
                      {cancelled && " · בוטל"}
                    </td>
                    <td className={`tabular-nums ${color}`}>
                      <bdi>
                        {t.type === "debt" ? "+" : "−"}
                        {formatAgorot(t.amount)}
                      </bdi>
                    </td>
                    <td className="tabular-nums">{t.balance === null ? "—" : formatAgorot(t.balance)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {rows.length >= HISTORY_LIMIT && (
          <p className="mt-4 text-sm text-slate-600">מוצגות {HISTORY_LIMIT} הפעולות האחרונות בלבד.</p>
        )}
      </section>
    </div>
  );
}
