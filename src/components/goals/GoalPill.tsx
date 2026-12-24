"use client";

import { Star } from "lucide-react";
import Link from "next/link";
import { ItemIcon } from "@/components/ui";
import styles from "@/components/ui/Rows.module.css";
import { currentMilestone, goalProgress, isStale, priorityGoal, type Goal } from "@/store/model";
import { useStore } from "@/store/StoreProvider";

/** A goal as its own progress bar; an active one with no number for a week gets a button to record it. */
export function GoalPill({ goal }: { goal: Goal }) {
  const { state, today, openSheet } = useStore();
  const progress = goalProgress(state, goal);
  const active = goal.status === "active";
  const stage = active ? currentMilestone(state, goal.id)?.title : undefined;
  const note = [progress.label, stage, goal.year !== Number(today.slice(0, 4)) && `Năm ${goal.year}`].filter(Boolean).join(" · ");
  return <li className={styles.goalRow}>
    <Link href={`/preview/year/${goal.id}`} className={styles.goal}>
      {!progress.empty && <i aria-hidden="true" style={{ width: `${progress.percent}%` }} />}
      <span className={styles.rowTitle}>{goal.id === priorityGoal(state)?.id && <><Star size={14} className={styles.star} aria-hidden="true" /><span className="visually-hidden">Quan trọng: </span></>}{goal.title}</span>
      <span className={styles.goalValue}>{note}</span>
    </Link>
    {active && isStale(state, goal, today) && <button type="button" className={styles.measure} aria-label={`Ghi số đo: ${goal.title}`} title="Hơn 7 ngày chưa ghi"
      onClick={() => openSheet({ kind: "metric", goalId: goal.id })}><ItemIcon icon="📏" size={18} /></button>}
  </li>;
}
