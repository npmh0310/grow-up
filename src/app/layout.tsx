import { connection } from "next/server";
import { DailyActivityProvider } from "@/components/activity/DailyActivity";
import { vietnamDate } from "@/lib/dates";
import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";

// Host Grotesk (proposed in docs/ui-common.md) has no Vietnamese subset; Be Vietnam Pro keeps diacritics in one face.
const fontSans = Be_Vietnam_Pro({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin", "vietnamese"],
  variable: "--font-sans-face",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Grow Up", template: "%s · Grow Up" },
  description: "Quản lý mục tiêu và phát triển bản thân, làm cùng bạn bè.",
  other: { "page-type": "software", "site-kind": "software" },
  icons: { icon: "/brand/grow-up-icon.png", apple: "/brand/grow-up-apple-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f8f6f1",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();
  const day = vietnamDate(new Date());
  // Extensions (e.g. ColorZilla's cz-shortcut-listen) add attributes before hydration; only these two tags' own attributes are exempt.
  return (
    <html data-type="software" lang="vi" className={fontSans.variable} suppressHydrationWarning>
      <body suppressHydrationWarning><DailyActivityProvider initialDay={day}>{children}</DailyActivityProvider></body>
    </html>
  );
}
