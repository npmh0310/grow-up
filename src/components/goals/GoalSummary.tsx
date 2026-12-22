import { ProgressBar } from "@/components/ui";
import type { TodayGoal } from "@/fixtures/today";
import styles from "./GoalSummary.module.css";

export interface GoalSummaryProps {
  goal: TodayGoal;
  /** Linked tasks completed / total — derived by the caller. */
  done: number;
  total: number;
  nextStep?: string;
}

export function GoalSummary({ goal, done, total, nextStep }: GoalSummaryProps) {
  const percent = total ? Math.round((done / total) * 100) : 0;
  return (
    <article className={styles.goal} aria-label={`Mục tiêu: ${goal.title}`}>
      <h3 className={styles.title}>{goal.title}</h3>
      <p className={styles.description}>{goal.description}</p>
      {goal.result ? (
        <ProgressBar label="Kết quả đã ghi nhận" value={goal.result.value} max={goal.result.target} valueText={`${goal.result.value}/${goal.result.target} ${goal.result.unit}`} />
      ) : goal.resultNote ? (
        <p className={styles.description}>{goal.resultNote}</p>
      ) : total > 0 ? (
        <ProgressBar label="Tiến độ mục tiêu" value={done} max={total} valueText={`${percent}% · ${done}/${total} việc`} />
      ) : (
        <p className={styles.description}>Chưa có việc nào gắn với mục tiêu này.</p>
      )}
      <p className={styles.next}>
        <span>Bước kế tiếp</span>
        {nextStep ?? (total > 0 ? "Đã xong các việc gắn với mục tiêu." : "Thêm một việc nhỏ để bắt đầu.")}
      </p>
    </article>
  );
}
