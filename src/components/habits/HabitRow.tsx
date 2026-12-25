"use client";

import { ItemIcon, Tick } from "@/components/ui";
import styles from "@/components/ui/Rows.module.css";
import { tap } from "@/lib/device";
import { habitStreak, isHabitDue, weekOf, type AppState, type Day, type Habit } from "@/store/model";
import { useStore } from "@/store/StoreProvider";

/** Habits to show on a day. A recorded day stays visible even when the schedule changed later. */
export const habitsOn = (state: AppState, day: Day) => state.habits.filter((habit) => isHabitDue(habit, day) || habit.log.includes(day));

/** One habit on `day`: its week as seven dots, the tick on the right; the rest opens history and settings. */
export function HabitRow({ habit, day, tone }: { habit: Habit; day: Day; tone: number }) {
  const { today, act, openSheet } = useStore();
  const done = habit.log.includes(day);
  const streak = habitStreak(habit, day);
  return <li className={styles.habit}>
    <button type="button" className={styles.open} onClick={() => openSheet({ kind: "habit", id: habit.id })}>
      <span className={styles.tile} data-tone={tone % 3}><ItemIcon icon={habit.icon} size={19} /></span>
      <span className={styles.rowText}><span className={styles.rowTitle}>{habit.title}</span><span className={styles.muted}>{streak > 0 ? `${streak} lần liền` : "Bắt đầu nào"}</span></span>
      <span className={styles.dots} aria-hidden="true">{weekOf(day).map((entry) => <i key={entry} data-done={habit.log.includes(entry) || undefined} data-today={entry === day || undefined} />)}</span>
    </button>
    <Tick title={habit.title} done={done} disabled={day > today}
      onClick={() => { void tap(); act({ type: "toggleHabit", id: habit.id, day, today }, { message: done ? `Đã bỏ ghi nhận “${habit.title}”.` : `Đã ghi nhận “${habit.title}”.`, undo: true, share: !done && day === today && habit.title }); }} />
  </li>;
}
