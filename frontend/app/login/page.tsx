"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError, errorText } from "@/lib/client";
import { PinPad } from "@/components/PinPad";
import { Button, Card, ErrorText, Field } from "@/components/ui";

type Role = "owner" | "employee";
const ACCOUNTS: { role: Role; name: string; sub: string; initials: string }[] = [
  { role: "owner", name: "בעל המכולת", sub: "מנהל", initials: "בה" },
  { role: "employee", name: "עובד/ת קופה", sub: "עובד", initials: "עק" },
];

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<Role | null>(null);
  const [withPassword, setWithPassword] = useState(false);

  useEffect(() => {
    api<{ setUp: boolean }>("/api/setup")
      .then((r) => !r.setUp && router.replace("/setup"))
      .catch(() => {});
  }, [router]);

  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <div className="mb-6 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon.svg" alt="" width={88} height={88} className="mx-auto mb-3 rounded-2xl" />
          <h1 className="text-4xl font-bold text-teal-700">פנקס</h1>
          <p className="mt-1 text-slate-600">פנקס חובות דיגיטלי למכולת{role ? "" : " · בחרו משתמש"}</p>
        </div>
        {role ? (
          <div className="space-y-4">
            <AccountHeader
              role={role}
              onBack={() => {
                setRole(null);
                setWithPassword(false);
              }}
            />
            {withPassword ? <PasswordForm role={role} /> : <CodeForm role={role} />}
            <button
              type="button"
              onClick={() => setWithPassword(!withPassword)}
              className="mx-auto block rounded-lg px-3 py-2 text-slate-600 underline"
            >
              {withPassword ? "כניסה עם קוד" : "אין לכם קוד? כניסה עם סיסמה"}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {ACCOUNTS.map((a) => (
              <button
                key={a.role}
                onClick={() => setRole(a.role)}
                className="flex w-full items-center gap-4 rounded-2xl border border-slate-300 bg-white px-4 py-4 text-start hover:bg-slate-50 active:bg-slate-100"
              >
                <Initials text={a.initials} />
                <span>
                  <span className="block text-xl font-bold">{a.name}</span>
                  <span className="text-slate-600">{a.sub}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </Card>
    </main>
  );
}

function Initials({ text }: { text: string }) {
  return (
    <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-slate-100 text-xl font-bold text-teal-700">
      {text}
    </span>
  );
}

function AccountHeader({ role, onBack }: { role: Role; onBack: () => void }) {
  const account = ACCOUNTS.find((a) => a.role === role)!;
  return (
    <div className="flex items-center gap-3">
      <Initials text={account.initials} />
      <h2 className="flex-1 text-xl font-bold">{account.name}</h2>
      <Button type="button" variant="secondary" className="py-2 text-base" onClick={onBack}>
        החלפה
      </Button>
    </div>
  );
}

/** 4-digit login code: signs in on the 4th digit. */
function CodeForm({ role }: { role: Role }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);

  const submit = useCallback(
    async (code: string) => {
      setBusy(true);
      setError(null);
      try {
        await api("/api/auth/login", { body: { role, code } });
        router.replace("/");
      } catch (err) {
        setError(errorText(err));
        setResetKey((k) => k + 1);
        setBusy(false);
      }
    },
    [role, router],
  );

  return (
    <div className="space-y-4">
      <p className="text-center text-lg text-slate-700">הקישו קוד כניסה בן 4 ספרות</p>
      <PinPad tone="light" onComplete={submit} disabled={busy} resetKey={resetKey} />
      <ErrorText>{error}</ErrorText>
    </div>
  );
}

function PasswordForm({ role }: { role: Role }) {
  const router = useRouter();
  const account = ACCOUNTS.find((a) => a.role === role)!;
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          await api("/api/auth/login", { body: { username, password, role } });
          router.replace("/");
        } catch (err) {
          const wrongAccount = err instanceof ApiError && err.extra.reason === "wrong_account";
          setError(wrongAccount ? `המשתמש הזה לא מוגדר כ${account.sub}. חזרו ובחרו את החשבון השני.` : errorText(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      <Field label="שם משתמש" dir="ltr" autoComplete="username" autoCapitalize="none" value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus />
      <Field label="סיסמה" type="password" dir="ltr" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      <ErrorText>{error}</ErrorText>
      <Button className="w-full" disabled={busy}>
        {busy ? "נכנס…" : "כניסה"}
      </Button>
    </form>
  );
}
