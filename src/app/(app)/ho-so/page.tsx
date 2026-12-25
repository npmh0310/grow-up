import type { Metadata } from "next";
import { AppShell } from "@/components/layout";
import { ProfileView } from "@/components/friends/ProfileView";
import { StoreReady } from "@/store/StoreProvider";

export const metadata: Metadata = { title: "Hồ sơ" };

export default function Page() {
  return <AppShell breadcrumb={[{ label: "Trang chủ", href: "/" }, { label: "Hồ sơ" }]}>
    <StoreReady><ProfileView /></StoreReady>
  </AppShell>;
}
