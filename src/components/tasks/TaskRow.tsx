"use client";

import { Plus } from "lucide-react";
import { Tick } from "@/components/ui";
import styles from "@/components/ui/Rows.module.css";
import { tap } from "@/lib/device";
import { isOverdue, relativeDay, SHOW_LINKS, type Task } from "@/store/model";
import { useStore } from "@/store/StoreProvider";

/** One task line: tick on the right like habits, body opens the detail sheet, where importance is set too. Work not in today gets a button that brings it there. `planOnly` (a future day) keeps just the body. */
export function TaskRow({ task, hideGoal, showDay, planOnly }: { task: Task; hideGoal?: boolean; showDay?: boolean; planOnly?: boolean }) {
  const { state, today, act, openSheet } = useStore();
  const goal = hideGoal || !SHOW_LINKS ? undefined : state.goals.find((entry) => entry.id === task.goalId);
  const overdue = isOverdue(task, today);
  const day = overdue ? relativeDay(task.day!, today) : showDay && !task.doneAt ? (task.day ? relativeDay(task.day, today) : "Chưa hẹn ngày") : null;
  const inToday = !!task.day && task.day <= today;
  return <li className={styles.task} data-done={!!task.doneAt || undefined} data-important={task.focus || undefined}>
    <button type="button" className={styles.open} onClick={() => openSheet({ kind: "task", id: task.id })}>
      <span className={styles.rowTitle}>{task.title}{task.focus && <span className="visually-hidden"> (quan trọng)</span>}</span>
      {goal && <span className={styles.note}>{goal.title}</span>}
      {day && <span className={styles.note} data-late={overdue || undefined}>{day}</span>}
    </button>
    {!task.doneAt && !planOnly && !inToday && <button type="button" className={styles.bring} aria-label={`Đưa vào Hôm nay: ${task.title}`}
      onClick={() => act({ type: "planTask", id: task.id, day: today }, { message: "Đã đưa vào Hôm nay.", undo: true })}>
      <Plus size={14} strokeWidth={2.6} aria-hidden="true" />Hôm nay
    </button>}
    <Tick title={task.title} done={!!task.doneAt} important={task.focus} disabled={planOnly}
      onClick={() => { void tap(); act({ type: "toggleTask", id: task.id, today }, { message: task.doneAt ? "Đã mở lại việc." : "Xong một việc!", undo: true, share: !task.doneAt && task.title }); }} />
  </li>;
}
