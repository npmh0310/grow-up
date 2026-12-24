"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import { GoalPill } from "@/components/goals/GoalPill";
import { HabitRow, habitsOn } from "@/components/habits/HabitRow";
import { HeaderProgress, PageHeader, WeekStrip } from "@/components/layout/PageHeader";
import { TaskRow } from "@/components/tasks/TaskRow";
import { Button, ItemIcon, Section } from "@/components/ui";
import rows from "@/components/ui/Rows.module.css";
import {
  activeGoals, dayProgress, formatDay, lifeGoal, mondayOf, priorityGoal, shiftDay, tasksOn, weekdayOf,
  type AppState, type Day, type Habit, type Task,
} from "@/store/model";
import { useStore } from "@/store/StoreProvider";
import styles from "./Home.module.css";

/** Sunday asks for this week; any other day asks only while last week has no review. Quiet while there is nothing to look back on. */
export function reviewDue(state: AppState, today: Day) {
  const sunday = weekdayOf(today) === 0;
  const inWeek = (day?: Day) => !!day && (sunday || day < mondayOf(today));
  if (!state.tasks.some((task) => inWeek(task.doneAt)) && !state.habits.some((habit) => habit.log.some(inWeek))) return false;
  return !state.reviews.some((review) => review.id === (sunday ? mondayOf(today) : shiftDay(mondayOf(today), -7)));
}

/** Monday of the week to look back on, offered on Sunday and Monday only; opening it once is enough for that week. */
export function reviewWeek(state: AppState, today: Day): Day | null {
  if (weekdayOf(today) > 1 || !reviewDue(state, today)) return null;
  const monday = weekdayOf(today) === 0 ? mondayOf(today) : shiftDay(today, -7);
  return (state.quietSince ?? "") < shiftDay(monday, 6) ? monday : null;
}

const greeting = (hour: number) => hour < 4 || hour >= 18 ? "Chào buổi tối" : hour < 11 ? "Chào buổi sáng" : hour < 13 ? "Chào buổi trưa" : "Chào buổi chiều";
const never = () => () => {};

/** Greeting, week and today's count, then the quote. Rendered while data is still loading. */
export function HomeHero({ quote }: { quote: ReactNode }) {
  const { state, today, act, ready } = useStore();
  const review = reviewWeek(state, today);
  const { tasks, habits } = dayProgress(state, today);
  const total = tasks.total + habits.total;
  const done = tasks.done + habits.done;
  // The server does not know the visitor's hour.
  const hello = useSyncExternalStore(never, () => greeting(new Date().getHours()), () => "Xin chào");
  return <>
    <PageHeader title={<><span className="visually-hidden">Trang chủ: </span>{hello}</>}
      description={<time dateTime={today}>{formatDay(today, { weekday: "long", day: "numeric", month: "long" })}</time>}>
      <nav aria-label="Các ngày trong tuần"><WeekStrip day={today} today={today} /></nav>
      <HeaderProgress percent={total ? done / total * 100 : 0} steps={total}>{!ready ? " " : total ? <><b>{done}</b>/{total} xong</> : "Hôm nay còn trống"}</HeaderProgress>
    </PageHeader>
    <div className={styles.energy}>{quote}</div>
    {review && <Link href="/preview/review" className={styles.review} onClick={() => act({ type: "quiet", today })}>
      <ItemIcon icon="🗓️" size={17} />Nhìn lại tuần {formatDay(review)} đến {formatDay(shiftDay(review, 6))}<ChevronRight size={16} aria-hidden="true" />
    </Link>}
  </>;
}

/** Hidden: Home is for habits, today's tasks and the year; the 100 things keep their own screen. */
const SHOW_LIFE: boolean = false;

const MAX_ROWS = 8;
/** A long day shows what is left first. */
const shorten = <T,>(list: T[], isDone: (item: T) => boolean) =>
  list.length > MAX_ROWS ? [...list].sort((a, b) => Number(isDone(a)) - Number(isDone(b))).slice(0, MAX_ROWS) : list;

const more = (what: string, total: number) => total > MAX_ROWS && <Link href="/preview/today" className={rows.more} aria-label={`Xem tất cả ${what}`}>Xem tất cả</Link>;

/** A ticked row keeps its position. */
function Habits() {
  const { state, today, openSheet } = useStore();
  const habits = habitsOn(state, today);
  const isDone = (habit: Habit) => habit.log.includes(today);
  return <Section id="home-habits" title="Thói quen" done={habits.filter(isDone).length} count={habits.length} more={more("thói quen", habits.length)}>
    {habits.length === 0 && <div className={rows.empty}><p className={rows.muted}>Hôm nay không có thói quen nào.</p>
      <Button size="sm" variant="secondary" onClick={() => openSheet({ kind: "add", tab: "habit" })}>+ Thói quen</Button></div>}
    <ul role="list" aria-labelledby="home-habits">{shorten(habits, isDone).map((habit, i) => <HabitRow key={habit.id} habit={habit} day={today} tone={i} />)}</ul>
  </Section>;
}

/** Today's tasks and the ones left from before, important first. */
function Tasks() {
  const { state, today, openSheet } = useStore();
  const tasks = tasksOn(state, today, today).sort((a, b) => Number(b.focus) - Number(a.focus));
  const isDone = (task: Task) => !!task.doneAt;
  return <Section id="home-tasks" title="Việc hôm nay" done={tasks.filter(isDone).length} count={tasks.length} more={more("việc hôm nay", tasks.length)}>
    {tasks.length === 0 && <div className={rows.empty}><p className={rows.muted}>Hôm nay chưa có việc nào.</p>
      <Button size="sm" onClick={() => openSheet({ kind: "add", tab: "task", day: today })}>+ Thêm việc</Button></div>}
    <ul role="list" aria-labelledby="home-tasks">{shorten(tasks, isDone).map((task) => <TaskRow key={task.id} task={task} />)}</ul>
  </Section>;
}

export function HomeView() {
  const { state, today, openSheet } = useStore();
  const important = priorityGoal(state)?.id;
  // The important goal first, whatever its place in the list.
  const active = activeGoals(state).sort((a, b) => Number(b.id === important) - Number(a.id === important));
  const goals = active.slice(0, 3);
  const lived = state.life.filter((item) => item.doneAt).length;
  const waiting = state.life.filter((item) => !item.doneAt);
  // A different one each day.
  const wish = waiting[Date.parse(today) / 86_400_000 % waiting.length];

  return <div className={styles.columns}>
      <div className={styles.column}>
        <Habits />
        <Tasks />
      </div>

      <div className={styles.column}>
        <Section id="home-goals" title="Năm nay" more={active.length > goals.length && <Link href="/preview/year" className={rows.more}>Xem tất cả</Link>}>
          <ul role="list">{goals.map((goal) => <GoalPill key={goal.id} goal={goal} />)}</ul>
          {goals.length === 0 && <div className={rows.empty}><p className={rows.muted}>Chưa có mục tiêu nào đang làm.</p><Button size="sm" variant="secondary" onClick={() => openSheet({ kind: "add", tab: "goal" })}>+ Mục tiêu</Button></div>}
        </Section>

        {SHOW_LIFE && state.life.length > 0 && <section aria-labelledby="home-life">
          <div className={rows.sectionHead}>
            <h2 id="home-life" className={rows.heading}>100 điều</h2>
            <span className={rows.count}>Đã làm {lived}/{lifeGoal(state)}</span>
          </div>
          <Link href="/preview/life" className={styles.wish}>
            <span className={rows.rowText}><span className={rows.rowTitle}>{wish?.title ?? "Viết thêm một điều"}</span><span className={rows.muted}>{wish ? "Bạn còn muốn làm" : "Đã làm hết những điều đã viết"}</span></span>
            <ChevronRight size={18} aria-hidden="true" />
          </Link>
        </section>}

        {state.sample && <p className={styles.sample}>Đây là dữ liệu mẫu. Mở menu cá nhân để bắt đầu trống.</p>}
      </div>
  </div>;
}
