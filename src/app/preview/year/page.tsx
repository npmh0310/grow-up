import type { Metadata } from "next";
import { connection } from "next/server";
import { AppShell, PageHeader } from "@/components/layout";
import { YearGoals } from "@/components/planning/YearGoals";
import styles from "@/components/planning/Planning.module.css";

export const metadata: Metadata = { title: "Năm nay" };

export default async function YearPage() {
  await connection();
  const year = new Intl.DateTimeFormat("vi-VN", { year: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  return <AppShell breadcrumb={[{ label: "Trang chủ", href: "/" }, { label: "Năm nay" }]}>
    <PageHeader illustration="year" title="Năm nay" description={`${year} · Những đích đáng dành thời gian.`} />
    <YearGoals />
    <p className={styles.note}>Mục tiêu và tiến độ là dữ liệu mẫu. Đây là nơi nhìn cả năm; các việc cần làm nằm trong Hôm nay.</p>
  </AppShell>;
}
