import { connection } from "next/server";
import { SheetHost } from "@/components/sheets/SheetHost";
import { Offline } from "@/components/layout/Offline";
import { Toast } from "@/components/layout/Toast";
import { StoreProvider } from "@/store/StoreProvider";
import { googleReady } from "@/lib/googleLogin";
import { themeScript } from "@/lib/theme";
import { vietnamDate } from "@/lib/dates";
import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

// Rounded like the mascot and the controls, with a full Vietnamese subset; one variable file covers every weight.
const fontSans = Nunito({
  subsets: ["latin", "vietnamese"],
  variable: "--font-sans-face",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Grow Up", template: "%s · Grow Up" },
  description: "Quản lý mục tiêu và phát triển bản thân, làm cùng bạn bè.",
  other: { "page-type": "software", "site-kind": "software" },
  // Older iPhones ignore the manifest and need this to open without the Safari bars.
  // black-translucent: the page runs up behind the Dynamic Island; body::after keeps the white clock readable.
  appleWebApp: { capable: true, title: "Grow Up", statusBarStyle: "black-translucent" },
  icons: { icon: "/brand/grow-up-icon.png", apple: "/brand/grow-up-apple-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Android paints its status bar with this; dark is the header under --header-shade.
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#05555c" }, { media: "(prefers-color-scheme: dark)", color: "#0c4349" }],
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();
  const day = vietnamDate(new Date());
  // Dev only: a security extension marks every tag (React reports a hydration error) and its own script crashes; keep both out of the "Issues" badge.
  const devScript = process.env.NODE_ENV === "development" ? `;new MutationObserver(function(l){l.forEach(function(m){m.target.removeAttribute("bis_skin_checked")})}).observe(document.documentElement,{subtree:true,attributeFilter:["bis_skin_checked"]});addEventListener("unhandledrejection",function(e){if(e.reason&&/chrome-extension:/.test(e.reason.stack))e.stopImmediatePropagation()},true)` : "";
  // Extensions (e.g. ColorZilla's cz-shortcut-listen) add attributes before hydration; only these two tags' own attributes are exempt.
  return (
    <html data-type="software" lang="vi" className={fontSans.variable} suppressHydrationWarning>
      <body suppressHydrationWarning><script dangerouslySetInnerHTML={{ __html: themeScript + devScript }} /><StoreProvider initialDay={day} canSignIn={googleReady()}>{children}<SheetHost /><Toast /><Offline /></StoreProvider></body>
    </html>
  );
}
