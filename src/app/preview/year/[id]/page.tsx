import type { Metadata } from "next";
import { AppShell } from "@/components/layout";
import { GoalView } from "@/components/goals/GoalView";
import { StoreReady } from "@/store/StoreProvider";

export const metadata: Metadata = { title: "Mục tiêu" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AppShell breadcrumb={[{ label: "Trang chủ", href: "/" }, { label: "Năm nay", href: "/preview/year" }, { label: "Mục tiêu" }]}>
    <StoreReady><GoalView id={id} /></StoreReady>
  </AppShell>;
}
