import type { Metadata } from "next";
import { AppShell } from "@/components/layout";
import { TodayView } from "./TodayView";

export const metadata: Metadata = { title: "Hôm nay" };

export default function TodayPreviewPage() {
  return (
    <AppShell breadcrumb={[{ label: "Trang chủ", href: "/" }, { label: "Hôm nay" }]}>
      <TodayView />
    </AppShell>
  );
}
