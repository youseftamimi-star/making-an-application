import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "הצהרת נגישות – פנקס" };

// TODO(owner): fill in the real accessibility coordinator before going live — the law requires a way to
// reach the operator about accessibility problems.
const CONTACT = {
  name: "רכז/ת הנגישות של פנקס",
  phone: "",
  email: "",
};
const LAST_UPDATED = "29.11.2026";

export default function AccessibilityStatementPage() {
  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-8 leading-relaxed">
      <Link href="/" className="mb-6 inline-block text-blue-800 underline">
        חזרה לפנקס
      </Link>
      <h1 className="mb-4 text-3xl font-bold">הצהרת נגישות</h1>

      <section className="mb-6 space-y-2">
        <p>
          אנחנו רואים חשיבות רבה במתן שירות שוויוני לכל המשתמשים, ובכלל זה לאנשים עם מוגבלות. פנקס הותאם לנגישות לפי
          תקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע&quot;ג-2013, ולפי התקן הישראלי ת&quot;י 5568
          חלק 1, המבוסס על הנחיות WCAG 2.0 ברמה AA.
        </p>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-xl font-bold">מה עשינו כדי להנגיש את פנקס</h2>
        <ul className="list-disc space-y-1 ps-6">
          <li>הממשק כולו בעברית, מימין לשמאל, עם הגדרת שפה וכיוון נכונים לקוראי מסך.</li>
          <li>אפשר להפעיל את כל המסכים במקלדת בלבד, ומיקוד המקלדת מסומן במסגרת בולטת.</li>
          <li>בכל מסך פנימי יש קישור &quot;דילוג לתוכן העיקרי&quot; בתחילת העמוד.</li>
          <li>כפתורים ושדות מתויגים לקוראי מסך, והודעות שגיאה מוקראות אוטומטית.</li>
          <li>אפשר להגדיל את המסך בצביטה (זום) במכשירים ניידים.</li>
          <li>המערכת מכבדת את הגדרת &quot;הפחתת תנועה&quot; של מערכת ההפעלה.</li>
        </ul>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-xl font-bold">איך משתמשים בתפריט הנגישות</h2>
        <p className="mb-2">
          בפינת המסך יש כפתור עגול כחול עם סמל נגישות. לחיצה עליו פותחת תפריט שבו אפשר:
        </p>
        <ul className="list-disc space-y-1 ps-6">
          <li>להגדיל או להקטין את גודל הטקסט.</li>
          <li>להפעיל ניגודיות גבוהה (רקע שחור וטקסט לבן).</li>
          <li>להציג את המסך בגווני אפור.</li>
          <li>להדגיש קישורים וכפתורים.</li>
          <li>לעבור לגופן פשוט וקריא יותר.</li>
          <li>לעצור אנימציות והבהובים.</li>
          <li>להגדיל את סמן העכבר.</li>
        </ul>
        <p className="mt-2">
          ההגדרות נשמרות במכשיר ונשארות גם בכניסה הבאה. אפשר לסגור את התפריט במקש Esc ולאפס את כל ההגדרות בכפתור
          &quot;איפוס הגדרות&quot;.
        </p>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-xl font-bold">חלקים שעדיין אינם נגישים במלואם</h2>
        <p>
          מסך הקוד הסודי של הלקוח מוצג במסך מלא כדי לשמור על פרטיות, ולכן כפתור תפריט הנגישות מוסתר מתחתיו. ההגדרות
          שנבחרו לפני כן (גודל טקסט, ניגודיות ועוד) ממשיכות לפעול גם במסך זה. לקוח שמתקשה בהקלדת הקוד יכול לבקש מהמוכר
          אישור בעלים כחלופה. אם נתקלתם בחלק אחר שאינו נגיש, נשמח שתספרו לנו.
        </p>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-xl font-bold">פנייה בנושא נגישות</h2>
        <p className="mb-2">
          נתקלתם בבעיה? יש לכם הצעה לשיפור? פנו אלינו ונטפל בפנייה בהקדם:
        </p>
        <ul className="space-y-1">
          <li>שם: {CONTACT.name}</li>
          {CONTACT.phone && (
            <li>
              טלפון: <span dir="ltr">{CONTACT.phone}</span>
            </li>
          )}
          {CONTACT.email && (
            <li>
              דוא&quot;ל:{" "}
              <a href={`mailto:${CONTACT.email}`} className="text-blue-800 underline" dir="ltr">
                {CONTACT.email}
              </a>
            </li>
          )}
          {!CONTACT.phone && !CONTACT.email && <li>אפשר לפנות גם דרך בעל/ת החנות.</li>}
        </ul>
        <p className="mt-2">כדי שנוכל לעזור, ציינו את המסך שבו הייתה הבעיה, מה ניסיתם לעשות ובאיזה מכשיר ודפדפן השתמשתם.</p>
      </section>

      <p className="text-sm text-slate-600">ההצהרה עודכנה לאחרונה: {LAST_UPDATED}</p>
    </main>
  );
}
