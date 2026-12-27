import type { Metadata, Viewport } from "next";
import { Heebo } from "next/font/google";
import { Providers } from "./providers";
import { AccessibilityMenu } from "@/components/AccessibilityMenu";
import { A11Y_BOOT_SCRIPT } from "@/lib/a11y";
import "./globals.css";

const heebo = Heebo({ subsets: ["hebrew", "latin"], variable: "--font-heebo" });

export const metadata: Metadata = {
  title: "פנקס – חובות המכולת",
  description: "פנקס חובות דיגיטלי למכולת, עם אישור לקוח בקוד סודי",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "פנקס", statusBarStyle: "default" },
  icons: { icon: "/icons/icon.svg", apple: "/icons/icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the boot script below adds accessibility classes to <html> before React loads
    <html lang="he" dir="rtl" className={heebo.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: A11Y_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-dvh pb-24 font-sans antialiased">
        <Providers>{children}</Providers>
        <AccessibilityMenu />
      </body>
    </html>
  );
}
