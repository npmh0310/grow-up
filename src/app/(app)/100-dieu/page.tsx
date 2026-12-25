import type { Metadata } from "next";
import { AppShell } from "@/components/layout";
import { LifeView } from "@/components/life/LifeView";
import { StoreReady } from "@/store/StoreProvider";

export const metadata: Metadata = { title: "100 điều" };

export default function Page() {
  return <AppShell breadcrumb={[{ label: "Trang chủ", href: "/" }, { label: "100 điều" }]}>
    <StoreReady><LifeView /></StoreReady>
  </AppShell>;
}
