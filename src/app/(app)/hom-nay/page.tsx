import type { Metadata } from "next";
import { AppShell } from "@/components/layout";
import { TodayView } from "@/components/today/TodayView";
import { isDay } from "@/lib/dates";
import { StoreReady } from "@/store/StoreProvider";

export const metadata: Metadata = { title: "Hôm nay" };

export default async function Page({ searchParams }: { searchParams: Promise<{ day?: string | string[] }> }) {
  const { day } = await searchParams;
  const picked = typeof day === "string" && isDay(day) ? day : undefined;
  return <AppShell breadcrumb={[{ label: "Trang chủ", href: "/" }, { label: "Hôm nay" }]}>
    <StoreReady><TodayView key={picked} initialDay={picked} /></StoreReady>
  </AppShell>;
}
