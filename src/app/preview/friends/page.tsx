import type { Metadata } from "next";
import { AppShell } from "@/components/layout";
import { FriendsView } from "@/components/friends/FriendsView";
import { StoreReady } from "@/store/StoreProvider";

export const metadata: Metadata = { title: "Bạn bè" };

export default function Page() {
  return <AppShell breadcrumb={[{ label: "Trang chủ", href: "/" }, { label: "Bạn bè" }]}>
    <StoreReady><FriendsView /></StoreReady>
  </AppShell>;
}
