import type { Metadata } from "next";
import { AppShell } from "@/components/layout";
import { CrewView } from "@/components/crews/CrewView";
import { StoreReady } from "@/store/StoreProvider";

export const metadata: Metadata = { title: "Nhóm" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AppShell breadcrumb={[{ label: "Trang chủ", href: "/" }, { label: "Bạn bè", href: "/ban-be/nhom" }, { label: "Nhóm" }]}>
    <StoreReady><CrewView id={id} /></StoreReady>
  </AppShell>;
}
