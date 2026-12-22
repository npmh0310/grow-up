"use client";

import type { RefObject } from "react";
import { Button, Dialog, DialogClose } from "@/components/ui";
import type { demoYearGoals } from "@/fixtures/today";
import { GoalDetail, PriorityButton } from "./YearGoals";
import styles from "./Planning.module.css";

/** Year-goal drawer (bottom sheet on phones), opened in place via openGoal(). */
export function GoalSheet({ goal, open, onOpenChange, finalFocusRef }: {
  goal: (typeof demoYearGoals)[number] | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  finalFocusRef: RefObject<HTMLElement | null>;
}) {
  return (
    <Dialog
      open={open && goal !== undefined}
      onOpenChange={onOpenChange}
      finalFocusRef={finalFocusRef}
      title={goal?.title ?? ""}
      description="Mục tiêu năm"
      footer={<DialogClose asChild><Button variant="secondary">Đóng</Button></DialogClose>}
    >
      {goal && <div className={styles.sheetGoal}><PriorityButton goalId={goal.id} /><GoalDetail goalId={goal.id} onLeave={() => onOpenChange(false)} /></div>}
    </Dialog>
  );
}
