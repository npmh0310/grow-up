import type { Metadata } from "next";
import { AppShell, PageHeader } from "@/components/layout";
import { Gallery } from "./Gallery";

export const metadata: Metadata = { title: "Thành phần giao diện" };

export default function ComponentsPreviewPage() {
  return (
    <AppShell breadcrumb={[{ label: "Bản xem thử", href: "/preview" }, { label: "Thành phần giao diện" }]}>
      <PageHeader
        title="Thành phần giao diện"
        description="Mỗi control ở trạng thái mặc định, tắt, đang xử lý, lỗi và nội dung dài. Di chuột hoặc nhấn Tab để xem hover và focus."
      />
      <Gallery />
    </AppShell>
  );
}
