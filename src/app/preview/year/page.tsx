import type { Metadata } from "next";
import { AppShell } from "@/components/layout";
import { YearView } from "@/components/goals/YearView";
import { StoreReady } from "@/store/StoreProvider";

export const metadata: Metadata = { title: "Năm nay" };

export default function Page() {
  return <AppShell breadcrumb={[{ label: "Trang chủ", href: "/" }, { label: "Năm nay" }]}>
    <StoreReady><YearView /></StoreReady>
  </AppShell>;
}
