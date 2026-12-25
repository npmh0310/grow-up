import type { Metadata } from "next";
import { AppShell } from "@/components/layout";
import { ReviewView } from "@/components/review/ReviewView";
import { StoreReady } from "@/store/StoreProvider";

export const metadata: Metadata = { title: "Nhìn lại tuần" };

export default function Page() {
  return <AppShell breadcrumb={[{ label: "Trang chủ", href: "/" }, { label: "Nhìn lại tuần" }]}>
    <StoreReady><ReviewView /></StoreReady>
  </AppShell>;
}
