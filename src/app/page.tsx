import { Suspense } from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout";
import { DailyQuote } from "@/components/home/DailyQuote";
import { HomeHero, HomeView } from "@/components/home/HomeView";
import { StoreReady } from "@/store/StoreProvider";

export const metadata: Metadata = { title: "Trang chủ" };

export default function Home() {
  return <AppShell breadcrumb={[{ label: "Trang chủ" }]}>
    <HomeHero quote={<Suspense fallback={null}><DailyQuote /></Suspense>} />
    <StoreReady header={false}><HomeView /></StoreReady>
  </AppShell>;
}
