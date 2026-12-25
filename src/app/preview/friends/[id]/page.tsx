import type { Metadata } from "next";
import { AppShell } from "@/components/layout";
import { PairView } from "@/components/friends/PairView";
import { StoreReady } from "@/store/StoreProvider";

export const metadata: Metadata = { title: "Giữ chuỗi" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AppShell breadcrumb={[{ label: "Trang chủ", href: "/" }, { label: "Bạn bè", href: "/preview/friends" }, { label: "Giữ chuỗi" }]}>
    <StoreReady><PairView id={id} /></StoreReady>
  </AppShell>;
}
