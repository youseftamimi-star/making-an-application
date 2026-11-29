import type { Metadata } from "next";
import Link from "next/link";
import { AccessibilityIcon } from "@/components/AccessibilityIcon";

// Accessibility statement (הצהרת נגישות) required by the Service Accessibility Regulations, 2013.
// Public page: listed in middleware.ts so it opens without a login.
// Contact details come from NEXT_PUBLIC_ACCESSIBILITY_CONTACT (see .env.example); update UPDATED_AT on every revision.

export const metadata: Metadata = { title: "הצהרת נגישות – פנקס" };

const UPDATED_AT = "נובמבר 2026";
const CONTACT = process.env.NEXT_PUBLIC_ACCESSIBILITY_CONTACT;

export default function AccessibilityStatement() {
  return (
    <main id="main" className="mx-auto max-w-3xl space-y-6 p-4 py-8 leading-relaxed">
      <h1 className="flex items-center gap-3 text-3xl font-bold">
        <span className="inline-flex size-12 items-center justify-center rounded-full bg-blue-700 text-white">
          <AccessibilityIcon size={32} />
        </span>
        הצהרת נגישות
      </h1>
      <p>
        פנקס הוא פנקס חובות דיגיטלי למכולות. אנחנו רואים חשיבות בכך שכל אדם, כולל אנשים עם מוגבלות, יוכל להשתמש
        במערכת: המוכרים שעובדים בה והלקוחות שמאשרים בה פעולות בקוד סודי.
      </p>

      <Section title="רמת הנגישות">
        <p>
          המערכת הונגשה בהתאם לתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע״ג–2013, ולתקן
          הישראלי ת״י 5568, המבוסס על הנחיות WCAG 2.0 ברמה AA.
        </p>
      </Section>

      <Section title="מה עשינו כדי להנגיש את המערכת">
        <ul className="list-disc space-y-1 ps-6">
          <li>ממשק בעברית, מימין לשמאל, עם הגדרת שפה וכיוון לקוראי מסך.</li>
          <li>אפשר להפעיל את כל המערכת במקלדת בלבד, ומסגרת כחולה בולטת מסמנת את הרכיב שבפוקוס.</li>
          <li>קישור „דילוג לתוכן הראשי“ בתחילת כל עמוד.</li>
          <li>שדות, כפתורים ומסכי אישור מתויגים לקוראי מסך, והודעות שגיאה ואישור מוקראות אוטומטית.</li>
          <li>בהקשת קוד סודי, קורא המסך מודיע כמה ספרות הוקשו, בלי להקריא את הספרות עצמן.</li>
          <li>ניגודיות צבעים לפי התקן, ומידע לא מועבר באמצעות צבע בלבד (למשל עסקה שבוטלה מסומנת גם במילה „בוטל“).</li>
          <li>אפשר להגדיל את התצוגה עד 200% בלי לאבד תוכן.</li>
          <li>מי שהגדיר במכשיר „הפחתת תנועה“ לא יראה אנימציות.</li>
        </ul>
      </Section>

      <Section title="תפריט הנגישות">
        <p>
          בכל מסך יש כפתור נגישות עגול וכחול בפינה הימנית התחתונה. הוא פותח תפריט שבו כל אחד יכול להתאים את התצוגה
          לצרכיו. ההגדרות נשמרות במכשיר, ו„איפוס ההגדרות“ מחזיר את הכול לברירת המחדל.
        </p>
        <ul className="list-disc space-y-1 ps-6">
          <li>
            <b>לקויי ראייה:</b> הגדלה והקטנה של הטקסט (עד 150%), ניגודיות גבוהה, היפוך צבעים, גווני אפור (לעיוורון
            צבעים), גופן קריא, ריווח שורות ואותיות, וסמן עכבר גדול.
          </li>
          <li>
            <b>עיוורים:</b> הקראת טקסט בקול, שבה לחיצה או מעבר ב-Tab מקריאים את הרכיב. מסיבות פרטיות הקוד הסודי לעולם
            לא מוקרא. בנוסף, המערכת מותאמת לקוראי מסך.
          </li>
          <li>
            <b>חירשים וכבדי שמיעה:</b> המערכת לא מסתמכת על צליל, וכל הודעה מוצגת בטקסט. אפשר להפעיל „הודעות אישור
            ארוכות“, כך שהודעת האישור תישאר על המסך 4 שניות.
          </li>
          <li>
            <b>קשב, תנועה והתמצאות:</b> עצירת אנימציות והדגשת קישורים וכפתורים.
          </li>
        </ul>
        <p>התפריט משלים את ההנגשה המובנית של המערכת ולא מחליף אותה.</p>
      </Section>

      <Section title="איך משתמשים במערכת עם טכנולוגיה מסייעת">
        <ul className="list-disc space-y-1 ps-6">
          <li>
            <b>מקלדת:</b> Tab ו-Shift+Tab למעבר בין רכיבים, Enter להפעלה. במסך הקוד הסודי אפשר להקיש ספרות ישירות
            מהמקלדת, ו-Backspace מוחק ספרה.
          </li>
          <li>
            <b>הגדלה:</b> Ctrl ו-+ (במק: Cmd ו-+) להגדלה, Ctrl ו-0 לחזרה לגודל רגיל. בטלפון אפשר להגדיל בצביטה.
          </li>
          <li>
            <b>קוראי מסך:</b> המערכת בנויה לפי התקן כך שתעבוד בדפדפנים עדכניים (כמו Chrome ו-Edge) עם קוראי מסך נפוצים
            כמו NVDA ו-VoiceOver.
          </li>
        </ul>
      </Section>

      <Section title="מגבלות ידועות וחלופות">
        <ul className="list-disc space-y-1 ps-6">
          <li>
            אישור חוב או תשלום דורש מהלקוח להקיש קוד סודי בן 4 ספרות. לקוח שאינו יכול להקיש את הקוד בעצמו יכול לבקש
            מבעל העסק לאשר את הפעולה באישור בעלים, במקום הקוד.
          </li>
          <li>
            הודעת האישור הירוקה מוצגת כשנייה אחת בלבד, אבל היא גם מוקראת לקורא המסך, והפעולה מופיעה לאחר מכן בהיסטוריית
            הלקוח ובמסך „עסקאות אחרונות“.
          </li>
        </ul>
        <p>אם נתקלתם ברכיב שאינו נגיש, נשמח לדעת על כך ולתקן.</p>
      </Section>

      <Section title="פניות בנושא נגישות">
        <p>
          לפניות, בקשות ותלונות בנושא נגישות אפשר לפנות לבעל העסק שבו אתם משתמשים במערכת
          {CONTACT ? (
            <>
              , או לרכז הנגישות של פנקס: <span dir="auto">{CONTACT}</span>
            </>
          ) : null}
          .
        </p>
        <p>
          כדי שנוכל לטפל בפנייה, נשמח לפרטים: מה ניסיתם לעשות, באיזה עמוד, ובאיזה דפדפן, מכשיר וטכנולוגיה מסייעת
          השתמשתם.
        </p>
      </Section>

      <p className="text-sm text-slate-600">ההצהרה עודכנה לאחרונה: {UPDATED_AT}.</p>
      <p>
        <Link href="/" className="font-semibold underline">
          חזרה לפנקס
        </Link>
      </p>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}
