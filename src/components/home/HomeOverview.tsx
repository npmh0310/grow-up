"use client";

import Link from "next/link";
import { Illustration } from "@/components/ui/Illustration";
import { ArrowRight, Flame } from "lucide-react";
import { useDailyActivity } from "@/components/activity/DailyActivity";
import { Button, Checkbox, ProgressBar } from "@/components/ui";
import tile from "@/components/ui/Tile.module.css";
import styles from "./Home.module.css";

export function HomeOverview({ energy }: { energy: React.ReactNode }) {
  const { day, tasks, habits, toggleHabit, shortGoals, yearGoals, priority, resultNotice, setRecordGoal, toggleTask, openTask, openGoal } = useDailyActivity();
  const short = shortGoals.find((goal) => goal.goalId === priority) ?? shortGoals[0];
  const parent = yearGoals.find((goal) => goal.id === short.goalId)!;
  const next = tasks.find((task) => task.id === short.nextTaskId);
  const isRun = short.goalId === "g-run";
  const date = new Date(`${day}T12:00:00+07:00`);
  const dateLabel = new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "long", timeZone: "Asia/Ho_Chi_Minh" }).format(date);
  const weekday = new Intl.DateTimeFormat("vi-VN", { weekday: "long", timeZone: "Asia/Ho_Chi_Minh" }).format(date).replace(/(^|\s)\S/g, (c) => c.toUpperCase());
  const habitsDone = habits.filter((habit) => habit.recorded).length;
  const pending = tasks.filter((task) => !task.done);
  const tasksDone = tasks.length - pending.length;
  const pct = (value: number, target: number) => Math.round(Math.min(value / (target || 1), 1) * 100);
  return <div className={styles.home}>
    <h1 className="visually-hidden">Trang chủ</h1>
    <header className={styles.hero}>
      <span className={styles.dots} aria-hidden="true"><i /><i /><i /><i /><i /></span>
      <p className={styles.hello}>Chào bạn,<b>{weekday} vui nhé!</b></p>
      <time dateTime={day} className={styles.date}>{dateLabel}</time>
      <div className={styles.energy}>{energy}</div>
    </header>
    <div className={styles.feed}>
      <section aria-labelledby="journeys-title" className={`${tile.tile} ${tile.highlight} ${styles.focus}`}>
        <Illustration name="short" size={56} eager className={styles.art} />
        <p className={styles.eyebrow}>Chặng đang làm</p>
        <h2 id="journeys-title" className={styles.stageTitle}>{short.title}</h2>
        <p className={styles.parentLine}>Thuộc <button type="button" className={styles.parentGoal} onClick={(event) => openGoal(parent.id, event.currentTarget)}>{parent.title}</button></p>
        <p className={styles.metric}><strong>{short.value}</strong> / {short.target} {short.unit}</p>
        <ProgressBar label={`Kết quả chặng: ${short.title}`} hideLabel value={short.value} max={short.target} valueText={`${short.value}/${short.target} ${short.unit}`} className={styles.bar} />
        <div className={styles.focusActions}>
          {isRun ? <Button data-result-trigger={short.goalId} onClick={() => setRecordGoal(short.goalId)}><span>Ghi kết quả</span><ArrowRight size={16} aria-hidden="true" /></Button>
            : next && !next.done ? <Button onClick={(event) => openTask(next.id, event.currentTarget)}>Làm bước này <ArrowRight size={16} aria-hidden="true" /></Button>
            : <Button data-result-trigger={short.goalId} onClick={() => setRecordGoal(short.goalId)}>Ghi trang đã đọc <ArrowRight size={16} aria-hidden="true" /></Button>}
          {isRun && next && <button type="button" className={styles.ghostLink} onClick={(event) => openTask(next.id, event.currentTarget)}>Mở công việc</button>}
        </div>
      </section>
      <section aria-labelledby="home-today-title" className={`${tile.tile} ${tile.plain}`}>
        <h2 id="home-today-title" className={styles.eyebrow}>Việc hôm nay <span>{tasksDone}/{tasks.length} xong</span></h2>
        {pending.length ? <ul role="list" aria-labelledby="home-today-title" className={styles.rows}>{pending.slice(0, 3).map((task) => <li key={task.id}>
          <Checkbox label={task.title} hint={yearGoals.find((goal) => goal.id === task.goalId)?.title} checked={task.done} onChange={() => toggleTask(task.id)} />
        </li>)}</ul> : <p className={styles.allDone}>Xong hết việc hôm nay</p>}
        <h2 id="home-habits-title" className={`${styles.eyebrow} ${styles.subHead}`}>Thói quen <span>{habitsDone}/{habits.length} xong</span></h2>
        <ul role="list" aria-labelledby="home-habits-title" className={styles.rows}>{habits.map((habit) => <li key={habit.id}>
          <Checkbox label={habit.title} checked={habit.recorded} onChange={() => toggleHabit(habit.id)} hint={<span className={styles.streak}><Flame size={12} aria-hidden="true" />{habit.streakBefore + (habit.recorded ? 1 : 0)} ngày liền</span>} />
        </li>)}</ul>
        <Link href="/preview/today" className={styles.seeAll}>{pending.length > 3 ? `+${pending.length - 3} việc nữa · ` : ""}Xem tất cả <ArrowRight size={14} aria-hidden="true" /></Link>
      </section>
      <section aria-labelledby="other-goals-title" className={`${tile.tile} ${tile.plain}`}>
        <div className={styles.cellHead}><h2 id="other-goals-title" className={styles.eyebrow}>Mục tiêu năm</h2><Link href="/preview/year" className={styles.more}>Xem kế hoạch <ArrowRight size={14} aria-hidden="true" /></Link></div>
        <ul className={styles.goals} role="list">{yearGoals.map((goal) => {
          const stage = shortGoals.find((entry) => entry.goalId === goal.id)!;
          const [value, target, unit] = "result" in goal && goal.result ? [goal.result.value, goal.result.target, goal.result.unit] : [stage.value, stage.target, stage.unit];
          return <li key={goal.id} className={styles.goal}>
            <p className={styles.goalTitle}><button type="button" className={styles.goalLink} onClick={(event) => openGoal(goal.id, event.currentTarget)}>{goal.title}</button>{priority === goal.id && <span className={styles.priorityBadge}>Ưu tiên</span>}</p>
            <p className={styles.goalMetric}><strong>{value}</strong> / {target} {unit}<span>{pct(value, target)}%</span></p>
            <ProgressBar label={`Tiến độ: ${goal.title}`} hideLabel value={value} max={target} valueText={`${value}/${target} ${unit}`} className={styles.bar} />
          </li>;
        })}</ul>
      </section>
    </div>
    <p role="status" className={styles.demoNote}>{resultNotice}</p>
    <p className={styles.demoNote}>Bản xem thử · kế hoạch và số liệu mẫu, chưa do AI tạo. Thay đổi đồng bộ giữa các trang trong phiên, mất khi tải lại.</p>
  </div>;
}
