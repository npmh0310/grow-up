"use client";

import { useState } from "react";
import { HabitRow, habitsOn } from "@/components/habits/HabitRow";
import { HeaderProgress, PageHeader, WeekStepper, WeekStrip } from "@/components/layout/PageHeader";
import { DayLine } from "@/components/lines/Lines";
import { DayTasks } from "@/components/tasks/DayTasks";
import { TaskRow } from "@/components/tasks/TaskRow";
import { AddButton, Button, Fold, Section } from "@/components/ui";
import { formatDay, shiftDay, tasksOn, type Day } from "@/store/model";
import { useStore } from "@/store/StoreProvider";
import rows from "@/components/ui/Rows.module.css";
import styles from "./Today.module.css";

export function TodayView({ initialDay }: { /** Day tapped on Home. */ initialDay?: Day }) {
  const { state, today, openSheet } = useStore();
  // null follows today, so the screen rolls over at midnight.
  const [picked, setPicked] = useState<Day | null>(initialDay && initialDay !== today ? initialDay : null);
  const day = picked ?? today;
  const setDay = (next: Day) => setPicked(next === today ? null : next);
  const tasks = tasksOn(state, day, today);
  const unplanned = state.tasks.filter((task) => !task.day && !task.doneAt);
  const habits = habitsOn(state, day);
  const habitsDone = habits.filter((habit) => habit.log.includes(day)).length;
  const total = tasks.length + habits.length;
  const ticked = tasks.filter((task) => task.doneAt).length + habitsDone;

  return <div>
    <PageHeader title={day === today ? "Hôm nay" : formatDay(day, { weekday: "long" })} description={formatDay(day, { day: "numeric", month: "long" })}>
      <nav aria-label="Chọn ngày"><WeekStepper onStep={(days) => setDay(shiftDay(day, days))}><WeekStrip day={day} today={today} onPick={setDay} /></WeekStepper></nav>
      <HeaderProgress percent={total ? ticked / total * 100 : 0} steps={total}>{total ? <><b>{ticked}</b>/{total} xong</> : "Chưa có gì"}</HeaderProgress>
    </PageHeader>
    {day !== today && <Button variant="ghost" size="sm" className={styles.back} onClick={() => setDay(today)}>Về hôm nay</Button>}

    <div className={styles.columns}>
      <div className={styles.column}>
        {(habits.length > 0 || day >= today) && <Section id="today-habits" title="Thói quen" done={habitsDone} count={habits.length}
          more={day >= today && <AddButton label="Thêm thói quen" onClick={() => openSheet({ kind: "add", tab: "habit" })} />}>
          {habits.length === 0 && <div className={rows.empty}><p className={rows.muted}>Chưa có thói quen nào.</p></div>}
          <ul role="list" aria-labelledby="today-habits">{habits.map((habit, i) => <HabitRow key={habit.id} habit={habit} day={day} tone={i} />)}</ul>
        </Section>}

        <DayTasks day={day} />
        {day < today && <DayLine day={day} />}
      </div>

      <div className={styles.column}>
        {unplanned.length > 0 && <Fold title="Chưa hẹn ngày" count={unplanned.length}>
          <ul role="list">{unplanned.map((task) => <TaskRow key={task.id} task={task} />)}</ul>
        </Fold>}
      </div>
    </div>
  </div>;
}
