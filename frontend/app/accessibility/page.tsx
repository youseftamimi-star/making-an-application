import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "הצהרת נגישות – פנקס" };

/**
 * Accessibility statement (required for public-facing services under the Equal Rights for Persons with
 * Disabilities regulations, reg. 35). The store owner must fill in the contact details below.
 */
const CONTACT = {
  name: "[יש להשלים: שם רכז/ת הנגישות]",
  phone: "[יש להשלים: טלפון]",
  email: "[יש להשלים: דוא״ל]",
};
const UPDATED = "נובמבר 2026";

export default function AccessibilityStatement() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 leading-relaxed">
      <Link href="/" className="font-medium text-slate-700 underline underline-offset-4">
        ← חזרה לאפליקציה
      </Link>
      <h1 className="text-3xl font-bold">הצהרת נגישות</h1>

      <section className="space-y-2">
        <p>
          אנו רואים חשיבות רבה במתן שירות שוויוני ונגיש לכל המשתמשים, כולל אנשים עם מוגבלות. האפליקציה הונגשה בהתאם
          לתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע״ג–2013, ולתקן הישראלי ת״י 5568 המבוסס על
          הנחיות WCAG 2.0 ברמה AA.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">מה הונגש</h2>
        <ul className="list-disc space-y-1 ps-6">
          <li>ממשק בעברית מימין לשמאל, עם כותרות ותוויות לכל השדות.</li>
          <li>אפשר להפעיל את כל הפעולות במקלדת. מסך הקוד של הלקוח מקבל גם הקשה של ספרות במקלדת.</li>
          <li>סימון מיקוד ברור בניווט במקלדת.</li>
          <li>הודעות שגיאה ואישור מוקראות על ידי קוראי מסך.</li>
          <li>אפשר להגדיל את התצוגה בצביטה בטלפון ובטאבלט.</li>
          <li>האנימציות נעצרות אוטומטית כשמערכת ההפעלה מוגדרת להפחתת תנועה.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">תפריט הנגישות</h2>
        <p>
          בפינה התחתונה של כל מסך יש כפתור נגישות. בלחיצה עליו נפתח תפריט שבו אפשר:
        </p>
        <ul className="list-disc space-y-1 ps-6">
          <li>להגדיל ולהקטין את הטקסט (עד 200%).</li>
          <li>לעבור לניגודיות גבוהה או לגווני אפור.</li>
          <li>להדגיש קישורים וכפתורים.</li>
          <li>לעבור לגופן קריא ולהרחיב את הריווח בין שורות ואותיות.</li>
          <li>לעצור אנימציות, להדגיש את מיקוד המקלדת ולהגדיל את סמן העכבר.</li>
        </ul>
        <p>ההגדרות נשמרות במכשיר. אפשר לסגור את התפריט בכל רגע עם מקש Esc.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">מגבלות ידועות</h2>
        <ul className="list-disc space-y-1 ps-6">
          <li>
            מסך הקוד של הלקוח מוצג במסך מלא כדי להגן על פרטיות הקוד. כפתור הנגישות לא מופיע מעליו, אבל ההגדרות שנבחרו
            קודם ממשיכות לחול עליו.
          </li>
          <li>הצבעים שמסמנים כמה זמן לקוח לא שילם מלווים תמיד גם בטקסט, ולכן לא מסתמכים על צבע בלבד.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">נתקלתם בבעיה?</h2>
        <p>
          אם נתקלתם בקושי בשימוש או שיש לכם הצעה לשיפור, נשמח לשמוע ולתקן. פנו לרכז/ת הנגישות:
        </p>
        <ul className="space-y-1">
          <li>שם: {CONTACT.name}</li>
          <li>טלפון: {CONTACT.phone}</li>
          <li>דוא״ל: {CONTACT.email}</li>
        </ul>
      </section>

      <p className="text-sm text-slate-500">ההצהרה עודכנה לאחרונה: {UPDATED}</p>
    </main>
  );
}
