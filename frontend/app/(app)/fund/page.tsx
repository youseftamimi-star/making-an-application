"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorText, type Customer } from "@/lib/client";
import { formatAgorot, parseShekelsToAgorot } from "@/lib/money";
import { formatDateTime, normalizePhone } from "@/lib/format";
import { PinOverlay } from "@/components/PinOverlay";
import { Button, Card, ErrorText, Field } from "@/components/ui";
import { useMe } from "@/components/useMe";

type Move = { id: string; kind: "donation" | "gift"; amount: number; status: "active" | "cancelled"; createdAt: string };
type Fund = { balance: number; moves: Move[] };

/** Donor steps are full-screen and never show customer names; "pick" and "give" are for the owner only. */
type Step =
  | { name: "fund" }
  | { name: "amount" }
  | { name: "phone"; amount: number }
  | { name: "pin"; amount: number; phone: string }
  | { name: "thanks"; amount: number; donorName: string }
  | { name: "pick" }
  | { name: "give"; customer: Customer };

const PRESETS = [5000, 10000, 20000, 50000];

export default function FundPage() {
  const me = useMe();
  const qc = useQueryClient();
  const [step, setStep] = useState<Step>({ name: "fund" });
  const donorName = useRef("");
  const [err, setErr] = useState<string | null>(null);
  const isOwner = me.role === "owner";
  const q = useQuery({ queryKey: ["fund"], queryFn: () => api<Fund>("/api/fund"), refetchInterval: 5000, enabled: isOwner });

  if (!isOwner) return <ErrorText>אין לך הרשאה לעמוד זה.</ErrorText>;
  if (q.isPending) return <p className="p-8 text-center text-slate-500">טוען…</p>;
  if (q.isError) return <ErrorText>{errorText(q.error)}</ErrorText>;
  const { balance, moves } = q.data;
  const home = () => setStep({ name: "fund" });

  if (step.name === "pick") {
    return <PickCustomer fund={balance} onBack={home} onPick={(customer) => setStep({ name: "give", customer })} />;
  }
  if (step.name === "give") {
    return (
      <Give
        customer={step.customer}
        fund={balance}
        onBack={() => setStep({ name: "pick" })}
        onDone={() => {
          qc.invalidateQueries();
          home();
        }}
      />
    );
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-4 text-center">
        <div>
          <p className="text-4xl" aria-hidden>
            💚
          </p>
          <h1 className="text-xl font-bold">קופת עזרה בסתר</h1>
          <p data-testid="fund" className="text-5xl font-bold tabular-nums text-emerald-700">
            {formatAgorot(balance)}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button className="py-5" onClick={() => setStep({ name: "amount" })}>
            תרומה חדשה
          </Button>
          <Button variant="secondary" className="py-5" disabled={balance <= 0} onClick={() => setStep({ name: "pick" })}>
            חלוקה ללקוח
          </Button>
        </div>
      </Card>

      <ErrorText>{err}</ErrorText>
      <Card className="p-0">
        <h2 className="border-b border-slate-200 px-4 py-3 text-lg font-semibold">תנועות בקופה (בלי שמות)</h2>
        {moves.length === 0 && <p className="px-4 py-6 text-center text-slate-500">עוד אין תרומות</p>}
        <ul className="divide-y divide-slate-100">
          {moves.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <div className={m.status === "cancelled" ? "text-slate-500 line-through" : ""}>
                <span className="font-semibold">
                  {m.kind === "donation" ? "תרומה התקבלה" : "חולק ללקוח"} <bdi>{formatAgorot(m.amount)}</bdi>
                </span>
                <span className="ms-2 text-sm text-slate-500"><bdi>{formatDateTime(m.createdAt)}</bdi></span>
              </div>
              {m.status === "cancelled" ? (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">בוטל</span>
              ) : (
                m.kind === "donation" &&
                balance >= m.amount && (
                  <Button
                    variant="secondary"
                    className="py-1.5 text-sm"
                    onClick={async () => {
                      if (!confirm(`לבטל תרומה של ${formatAgorot(m.amount)}? הפעולה תירשם ביומן.`)) return;
                      setErr(null);
                      try {
                        await api(`/api/fund/donations/${m.id}/cancel`, { method: "POST" });
                      } catch (e) {
                        setErr(errorText(e));
                      }
                      qc.invalidateQueries({ queryKey: ["fund"] });
                    }}
                  >
                    ביטול תרומה
                  </Button>
                )
              )}
            </li>
          ))}
        </ul>
      </Card>

      {step.name === "amount" && <DonorAmount onClose={home} onNext={(amount) => setStep({ name: "phone", amount })} />}
      {step.name === "phone" && (
        <DonorPhone
          amount={step.amount}
          onBack={() => setStep({ name: "amount" })}
          onNext={(phone) => setStep({ name: "pin", amount: step.amount, phone })}
        />
      )}
      {step.name === "pin" && (
        <PinOverlay
          me={me}
          mode="confirm"
          title="עזרה בסתר"
          customerName={`תרומה של ${formatAgorot(step.amount)}`}
          prompt="הקישו את הקוד האישי שלכם לאישור התרומה"
          successText=""
          onPin={async (pin) => {
            const r = await api<{ donorName: string }>("/api/fund/donations", {
              body: { phone: step.phone, amount: step.amount, pin },
            });
            donorName.current = r.donorName;
          }}
          onClose={() => setStep({ name: "phone", amount: step.amount })}
          onDone={() => {
            qc.invalidateQueries({ queryKey: ["fund"] });
            setStep({ name: "thanks", amount: step.amount, donorName: donorName.current });
          }}
        />
      )}
      {step.name === "thanks" && (
        <div role="status" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-emerald-700 px-4 text-center text-white">
          <svg viewBox="0 0 24 24" width="140" height="140" className="animate-pop" fill="none" stroke="#ffffff" strokeWidth={2.5} aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <p className="text-3xl font-bold">הפעולה בוצעה בהצלחה</p>
          <p className="text-3xl font-bold">תודה רבה, {step.donorName}!</p>
          <p className="text-xl">התרומה שלך, {formatAgorot(step.amount)}, נכנסה לקופה.</p>
          <Button autoFocus variant="secondary" className="min-w-40" onClick={home}>
            סיום
          </Button>
        </div>
      )}
    </div>
  );
}

// --- donor side ------------------------------------------------------------

function DonorScreen({ label, back, onBack, children }: { label: string; back: string; onBack: () => void; children: ReactNode }) {
  return (
    <div role="dialog" aria-modal="true" aria-label={label} className="fixed inset-0 z-50 overflow-y-auto bg-slate-100">
      <div className="mx-auto max-w-lg space-y-5 px-4 py-4">
        <Button variant="secondary" className="py-2 text-base" onClick={onBack}>
          {back}
        </Button>
        {children}
      </div>
    </div>
  );
}

function DonorAmount({ onClose, onNext }: { onClose: () => void; onNext: (amount: number) => void }) {
  const [v, setV] = useState("");
  const [err, setErr] = useState<string | null>(null);
  return (
    <DonorScreen label="תרומה לקופה" back="ביטול" onBack={onClose}>
      <div className="text-center">
        <p className="text-5xl" aria-hidden>
          💚
        </p>
        <h2 className="text-3xl font-bold">עזרה בסתר</h2>
        <p className="text-slate-600">בחרו סכום. הוא ייכנס לקופה ויעזור למי שצריך, בלי שמות.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {PRESETS.map((a) => (
          <button
            key={a}
            onClick={() => onNext(a)}
            className="rounded-2xl bg-emerald-100 py-7 text-3xl font-bold tabular-nums text-emerald-800 active:bg-emerald-200"
          >
            {formatAgorot(a)}
          </button>
        ))}
      </div>
      <Card>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const a = parseShekelsToAgorot(v);
            if (!a || a > 10_000_000) return setErr("הזינו סכום תקין.");
            onNext(a);
          }}
        >
          <Field label="סכום אחר (₪)" inputMode="decimal" dir="ltr" autoComplete="off" value={v} onChange={(e) => setV(e.target.value)} />
          <ErrorText>{err}</ErrorText>
          <Button className="w-full">המשך</Button>
        </form>
      </Card>
    </DonorScreen>
  );
}

/** The phone picks the account and the PIN proves it: two customers may have the same 4-digit PIN. */
function DonorPhone({ amount, onBack, onNext }: { amount: number; onBack: () => void; onNext: (phone: string) => void }) {
  const [v, setV] = useState("");
  const [err, setErr] = useState<string | null>(null);
  return (
    <DonorScreen label="זיהוי התורם" back="שינוי סכום" onBack={onBack}>
      <h2 className="text-center text-3xl font-bold">תרומה של {formatAgorot(amount)}</h2>
      <Card>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const phone = normalizePhone(v);
            if (phone.length < 9 || phone.length > 13) return setErr("מספר טלפון לא תקין.");
            onNext(phone);
          }}
        >
          <Field
            label="הטלפון שלכם"
            hint="הפרטים שלכם לא יוצגו למי שיקבל את העזרה"
            type="tel"
            inputMode="numeric"
            dir="ltr"
            autoComplete="off"
            autoFocus
            value={v}
            onChange={(e) => setV(e.target.value)}
          />
          <ErrorText>{err}</ErrorText>
          <Button className="w-full">המשך לקוד</Button>
        </form>
      </Card>
    </DonorScreen>
  );
}

// --- owner side ------------------------------------------------------------

function PickCustomer({ fund, onBack, onPick }: { fund: number; onBack: () => void; onPick: (c: Customer) => void }) {
  const [s, setS] = useState("");
  const [dq, setDq] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDq(s.trim()), 120);
    return () => clearTimeout(t);
  }, [s]);
  const q = useQuery({
    queryKey: ["customers", dq],
    queryFn: () => api<Customer[]>(`/api/customers?q=${encodeURIComponent(dq)}`),
  });
  const rows = (q.data ?? []).filter((c) => c.balance > 0);
  return (
    <div className="space-y-4">
      <Button variant="secondary" className="py-2 text-base" onClick={onBack}>
        חזרה לקופה
      </Button>
      <div>
        <h1 className="text-2xl font-bold">למי לעזור?</h1>
        <p className="text-slate-600">בקופה {formatAgorot(fund)}. רק בעל העסק רואה את הרשימה.</p>
      </div>
      <Field label="חיפוש לקוח" autoComplete="off" value={s} onChange={(e) => setS(e.target.value)} />
      {q.isError && <ErrorText>{errorText(q.error)}</ErrorText>}
      <Card className="p-0">
        <ul className="divide-y divide-slate-100">
          {rows.map((c) => (
            <li key={c.id}>
              <button onClick={() => onPick(c)} className="flex w-full items-center justify-between gap-3 px-5 py-4 text-start hover:bg-slate-50">
                <span className="text-xl font-semibold">{c.name}</span>
                <span className="text-xl font-bold tabular-nums text-rose-600">{formatAgorot(c.balance)}</span>
              </button>
            </li>
          ))}
          {q.isSuccess && rows.length === 0 && <li className="px-4 py-6 text-center text-slate-500">אין לקוחות עם חוב</li>}
        </ul>
      </Card>
    </div>
  );
}

function Give({ customer: c, fund, onBack, onDone }: { customer: Customer; fund: number; onBack: () => void; onDone: () => void }) {
  const me = useMe();
  const max = Math.min(fund, c.balance);
  const [v, setV] = useState(String(max / 100));
  const [err, setErr] = useState<string | null>(null);
  const [amount, setAmount] = useState<number | null>(null);
  return (
    <div className="space-y-4">
      <Button variant="secondary" className="py-2 text-base" onClick={onBack}>
        בחירת לקוח אחר
      </Button>
      <Card>
        <h1 className="text-2xl font-bold">עזרה בסתר עבור {c.name}</h1>
        <p className="mb-4 text-slate-600">
          חוב {formatAgorot(c.balance)} · בקופה {formatAgorot(fund)}
        </p>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const a = parseShekelsToAgorot(v);
            if (!a || a > max) return setErr(`הזינו סכום עד ${formatAgorot(max)}.`);
            setErr(null);
            setAmount(a);
          }}
        >
          <Field label="כמה להוריד מהחוב? (₪)" inputMode="decimal" dir="ltr" autoComplete="off" value={v} onChange={(e) => setV(e.target.value)} />
          <ErrorText>{err}</ErrorText>
          <Button className="w-full">המשך</Button>
        </form>
      </Card>
      {amount && (
        <PinOverlay
          me={me}
          mode="confirm"
          title="עזרה בסתר"
          customerName={c.name}
          prompt="הקישו קוד בעלים לאישור"
          successText="העזרה נרשמה"
          summary={{ type: "payment", label: "מהקופה", before: c.balance, amount, after: c.balance - amount }}
          onPin={(managerPin) => api("/api/fund/gifts", { body: { customerId: c.id, amount, managerPin } })}
          onClose={() => setAmount(null)}
          onDone={onDone}
        />
      )}
    </div>
  );
}
