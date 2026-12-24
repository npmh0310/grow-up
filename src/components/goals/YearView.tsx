"use client";

import { ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { HeaderProgress, PageHeader } from "@/components/layout";
import { Button, EmptyState, Illustration } from "@/components/ui";
import { isRecapSeason, recapYear } from "@/components/recap/yearStats";
import type { Goal } from "@/store/model";
import { useStore } from "@/store/StoreProvider";
import { GoalPill } from "./GoalPill";
import { JoinDialog } from "./JoinDialog";
import styles from "./Goals.module.css";

/** Compact list of goals; each row opens the goal page. */
export function YearView() {
  const { state, today, openSheet } = useStore();
  const year = Number(today.slice(0, 4));
  // Newest year first, so an unfinished goal from last year stays in view under this year's.
  const byStatus = (status: Goal["status"]) => state.goals.filter((goal) => goal.status === status).sort((a, b) => b.year - a.year);
  const active = byStatus("active");
  // Paused goals wait outside the count.
  const done = byStatus("done").length;
  const counted = active.length + done;
  const openAdd = () => openSheet({ kind: "add", tab: "goal" });
  const add = <Button onClick={openAdd}><Plus size={18} aria-hidden="true" />Mục tiêu mới</Button>;

  return <>
    <PageHeader title="Năm nay" description={`Năm ${year} · ${active.length} mục tiêu đang làm`}>
      {counted > 0 && <HeaderProgress percent={done / counted * 100} steps={counted}><b>{done}</b>/{counted} xong</HeaderProgress>}
    </PageHeader>
    {isRecapSeason(today) && <Link href="/preview/recap" className={styles.recap}>Xem lại năm {recapYear(today)} của bạn<ChevronRight size={18} aria-hidden="true" /></Link>}
    {state.goals.length === 0
      ? <EmptyState centered headingLevel={2} icon={<Illustration name="year" size={120} />} title="Năm nay bạn muốn đi tới đâu?"
          description="Viết ra vài mục tiêu. Trang chủ sẽ nhắc bạn mỗi ngày." action={<div className={styles.start}>{add}<JoinDialog /></div>} />
      : <div className={styles.split}>
          <section aria-labelledby="year-active" className={styles.section}>
            <h2 id="year-active" className="visually-hidden">Đang làm</h2>
            {active.length ? <GoalList goals={active} /> : <p className={styles.muted}>Chưa có mục tiêu nào đang làm.</p>}
            <div className={styles.entries}>
              <Button variant="ghost" className={styles.entry} onClick={openAdd}><Plus size={18} aria-hidden="true" />Mục tiêu mới</Button>
              <JoinDialog />
            </div>
          </section>
          <div className={styles.side}>
            {(["paused", "done"] as const).map((status) => {
              const goals = byStatus(status);
              return goals.length > 0 && <details key={status} className={styles.group}>
                <summary className={styles.summary}><ChevronRight size={18} aria-hidden="true" />{status === "paused" ? "Tạm dừng" : "Đã xong"} ({goals.length})</summary>
                <GoalList goals={goals} />
              </details>;
            })}
          </div>
        </div>}
  </>;
}

function GoalList({ goals }: { goals: Goal[] }) {
  return <ul role="list">{goals.map((goal) => <GoalPill key={goal.id} goal={goal} />)}</ul>;
}
