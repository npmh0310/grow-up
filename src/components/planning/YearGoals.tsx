"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Check, Flag } from "lucide-react";
import { useDailyActivity } from "@/components/activity/DailyActivity";
import { Button, ProgressBar, buttonClassName } from "@/components/ui";
import styles from "./Planning.module.css";
import tile from "@/components/ui/Tile.module.css";

export function PriorityButton({ goalId }: { goalId: string }) {
  const { priority, setPriority } = useDailyActivity();
  return <Button size="sm" variant="ghost" aria-pressed={priority === goalId} onClick={() => setPriority(goalId)}>{priority === goalId ? <><Check size={14} aria-hidden="true" />Đang ưu tiên</> : "Ưu tiên trên Trang chủ"}</Button>;
}

/** Result, current stage and next step of one year goal; shared by the Năm nay card and GoalSheet. */
export function GoalDetail({ goalId, onLeave }: { goalId: string; onLeave?: () => void }) {
  const { tasks, yearGoals, shortGoals, setRecordGoal } = useDailyActivity();
  const goal = yearGoals.find((entry) => entry.id === goalId)!;
  const short = shortGoals.find((entry) => entry.goalId === goalId)!;
  const next = tasks.find((task) => task.goalId === goalId && !task.done);
  return <>
    <div className={styles.annualBody}>
      <div className={styles.outcome}><h3>Kết quả đã ghi nhận</h3>{goal.result ? <><p className={styles.resultNumber}>{goal.result.value}<span> / {goal.result.target} {goal.result.unit}</span></p><ProgressBar label="Kết quả đã ghi nhận" hideLabel value={goal.result.value} max={goal.result.target} /></> : <p>{goal.resultNote}</p>}<Button size="sm" variant="secondary" data-result-trigger={goal.id} onClick={() => setRecordGoal(goal.id)}>Cập nhật kết quả</Button></div>
      <div className={styles.currentStage}><h3>{short.title}</h3><ProgressBar label={`Kết quả chặng: ${short.title}`} value={short.value} max={short.target} valueText={`${short.value}/${short.target} ${short.unit}`} hideLabel /><p>{short.value}/{short.target} {short.unit} · chặng hiện tại</p><div className={styles.next}><span>Bước tiếp theo</span><p>{next?.title ?? "Đã hoàn thành các việc của chặng này."}</p>{next && <Link href={`/preview/today#task-${next.id}`} onClick={onLeave} className={buttonClassName({ variant: "primary", size: "sm", className: styles.action })}>Làm bước tiếp theo <ArrowRight size={16} aria-hidden="true" /></Link>}</div></div>
    </div>
  </>;
}

export function YearGoals() {
  const { yearGoals, resultNotice } = useDailyActivity();
  return <div className={styles.annualList}>{yearGoals.map((goal, i) => <article key={goal.id} className={`${tile.tile} ${tile.cut} ${i % 2 ? tile.butter : tile.sage}`}>
    <span className={tile.cornerChip} aria-hidden="true">{goal.result ? <BookOpen size={18} /> : <Flag size={18} />}</span>
    <div className={styles.goalHead}><h2>{goal.title}</h2><PriorityButton goalId={goal.id} /></div>
    <GoalDetail goalId={goal.id} />
  </article>)}<p role="status" className={styles.note}>{resultNotice}</p></div>;
}
