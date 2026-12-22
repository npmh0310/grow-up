import { Suspense } from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout";
import { Skeleton } from "@/components/ui";
import { HomeOverview } from "@/components/home/HomeOverview";
import { DailyQuote } from "@/components/home/DailyQuote";

export const metadata: Metadata = { title: "Trang chủ" };

export default function Home() {
  return <AppShell breadcrumb={[{ label: "Trang chủ" }]}>
    <HomeOverview energy={<Suspense fallback={<Skeleton lines={1} height={18} label="Đang lấy câu tiếp năng lượng…" />}><DailyQuote /></Suspense>} />
  </AppShell>;
}
