import type { Metadata } from "next";
import { AppShell, PageHeader } from "@/components/layout";
import { LifeList } from "@/components/planning/LifeList";

export const metadata: Metadata = { title: "Cuộc đời" };

export default function LifePage() {
  return <AppShell breadcrumb={[{ label: "Trang chủ", href: "/" }, { label: "Cuộc đời" }]}>
    <PageHeader illustration="life" title="Cuộc đời" />
    <LifeList />
  </AppShell>;
}
