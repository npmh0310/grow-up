"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { HabitRow, habitsOn } from "@/components/habits/HabitRow";
import { HeaderProgress, PageHeader, WeekStepper, WeekStrip } from "@/components/layout/PageHeader";
import { TaskRow } from "@/components/tasks/TaskRow";
import { Button, EmptyState, Fold, Illustration, Section } from "@/components/ui";
import { formatDay, shiftDay, tasksOn, type Day, type Task } from "@/store/model";
import { useStore } from "@/store/StoreProvider";
import styles from "./Today.module.css";

export function TodayView({ initialDay }: { /** Day tapped on Home. */ initialDay?: Day }) {
  const { state, today, openSheet } = useStore();
  // null follows today, so the screen rolls over at midnight.
  const [picked, setPicked] = useState<Day | null>(initialDay && initialDay !== today ? initialDay : null);
  const day = picked ?? today;
  const setDay = (next: Day) => setPicked(next === today ? null : next);
  const tasks = tasksOn(state, day, today);
  const open = tasks.filter((task) => !task.doneAt);
  const done = tasks.filter((task) => task.doneAt);
  const focus = open.filter((task) => task.focus);
  const other = open.filter((task) => !task.focus);
  const unplanned = state.tasks.filter((task) => !task.day && !task.doneAt);
  const habits = habitsOn(state, day);
  const habitsDone = habits.filter((habit) => habit.log.includes(day)).length;
  const total = tasks.length + habits.length;
  const ticked = done.length + habitsDone;
  const past = day < today;

  return <div>
    <PageHeader title={day === today ? "Hôm nay" : formatDay(day, { weekday: "long" })} description={formatDay(day, { day: "numeric", month: "long" })}>
      <nav aria-label="Chọn ngày"><WeekStepper onStep={(days) => setDay(shiftDay(day, days))}><WeekStrip day={day} today={today} onPick={setDay} /></WeekStepper></nav>
      <HeaderProgress percent={total ? ticked / total * 100 : 0} steps={total}>{total ? <><b>{ticked}</b>/{total} xong</> : "Chưa có gì"}</HeaderProgress>
    </PageHeader>
    {day !== today && <Button variant="ghost" size="sm" className={styles.back} onClick={() => setDay(today)}>Về hôm nay</Button>}

    <div className={styles.columns}>
      <div className={styles.column}>
        {habits.length > 0 && <Section id="today-habits" title="Thói quen" done={habitsDone} count={habits.length}>
          <ul role="list" aria-labelledby="today-habits">{habits.map((habit, i) => <HabitRow key={habit.id} habit={habit} day={day} tone={i} />)}</ul>
        </Section>}

        {focus.length > 0 && <TaskList id="today-focus" title="Quan trọng" tasks={focus} planOnly={day > today} />}
        {other.length > 0 && <TaskList id="today-other" title={focus.length ? "Việc khác" : "Việc"} tasks={other} planOnly={day > today} />}

        {!open.length && (done.length && !past
          ? <div className={styles.cheer}>
            <Illustration name="daily" size={72} />
            <p><b>Xong hết việc rồi!</b><br />Nghỉ ngơi chút nhé.</p>
          </div>
          : !done.length && <EmptyState centered headingLevel={2} title={past ? "Ngày này chưa ghi việc nào xong" : "Ngày này còn trống"}
            description={past ? undefined : "Thêm một việc cho ngày này."} />)}

        {!past && <Button variant="ghost" className={styles.add} onClick={() => openSheet({ kind: "add", tab: "task", day })}>
          <Plus size={18} aria-hidden="true" />Thêm việc
        </Button>}
      </div>

      <div className={styles.column}>
        {done.length > 0 && <Fold title="Đã xong" count={done.length} open>
          <ul role="list">{done.map((task) => <TaskRow key={task.id} task={task} />)}</ul>
        </Fold>}
        {unplanned.length > 0 && <Fold title="Chưa hẹn ngày" count={unplanned.length}>
          <ul role="list">{unplanned.map((task) => <TaskRow key={task.id} task={task} />)}</ul>
        </Fold>}
      </div>
    </div>
  </div>;
}

function TaskList({ id, title, tasks, planOnly }: { id: string; title: string; tasks: Task[]; planOnly: boolean }) {
  return <Section id={id} title={title} count={tasks.length}>
    <ul role="list">{tasks.map((task) => <TaskRow key={task.id} task={task} planOnly={planOnly} />)}</ul>
  </Section>;
}
