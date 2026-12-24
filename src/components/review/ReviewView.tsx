"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import header from "@/components/layout/Header.module.css";
import { PageHeader, WeekStepper } from "@/components/layout/PageHeader";
import { Button, Textarea } from "@/components/ui";
import { SHOW_MILESTONES, formatDay, formatNumber, mondayOf, newId, shiftDay, weekActivity, weekdayName, weekdayOf, weekStats, type Day, type Review } from "@/store/model";
import { useStore } from "@/store/StoreProvider";
import styles from "./Review.module.css";

type Answers = Review["answers"];
const QUESTIONS = ["Tuần này làm được gì?", "Vướng ở đâu?", "Tuần tới đổi gì?"] as const;
const BLANK: Answers = ["", "", ""];
/** Unsaved text per week; outlives the screen so switching tabs does not drop it. shortcut: lost on reload, move to storage if that hurts. */
const kept: { drafts: Record<Day, Answers> } = { drafts: {} };
const keep = (drafts: Record<Day, Answers>) => { kept.drafts = drafts; };
const span = (monday: Day) => `${formatDay(monday)} đến ${formatDay(shiftDay(monday, 6))}`;

export function ReviewView() {
  const { state, today, act, notify } = useStore();
  const thisWeek = mondayOf(today);
  const lastWeek = shiftDay(thisWeek, -7);
  const saved = (monday: Day) => state.reviews.find((review) => review.id === monday)?.answers;
  // Sunday reviews the week ending today; other days pick up last week while it is still open.
  const [monday, setMonday] = useState<Day>(weekdayOf(today) !== 0 && !saved(lastWeek) ? lastWeek : thisWeek);
  // Unsaved text per week, so moving between weeks never drops what was typed.
  const [drafts, setDraftState] = useState(() => kept.drafts);
  const setDrafts = (next: Record<Day, Answers>) => { keep(next); setDraftState(next); };
  const stored = saved(monday);
  const answers = drafts[monday] ?? stored ?? BLANK;
  const dirty = answers.some((text, i) => text !== (stored ?? BLANK)[i]);
  const stats = weekStats(state, monday, today);
  const habitPercent = stats.habitsDue ? Math.round((stats.habitsDone / stats.habitsDue) * 100) : null;
  const plan = answers[2].split("\n").map((line) => line.trim().slice(0, 120)).filter((line) => line.length >= 2 && !state.tasks.some((task) => task.title === line && task.day === shiftDay(monday, 7)));

  const go = (to: Day) => {
    if (to === monday) return;
    if (dirty) notify(`Đã giữ bản nháp tuần ${span(monday)}. Quay lại để lưu nhé.`);
    setMonday(to);
  };
  const write = (index: number, text: string) => setDrafts({ ...drafts, [monday]: answers.map((old, i) => (i === index ? text : old)) as Answers });
  const save = () => {
    act({ type: "put", list: "reviews", item: { id: monday, answers: answers.map((text) => text.trim()) as Answers } }, { message: `Đã lưu tuần ${span(monday)}.`, undo: !!stored });
    const rest = { ...drafts };
    delete rest[monday];
    setDrafts(rest);
  };
  const makeTasks = () => {
    const day = shiftDay(monday, 7);
    // One put per line; the toast's undo only reaches the last one, so several lines skip undo instead of half-working.
    plan.forEach((title, i) => act({ type: "put", list: "tasks", item: { id: newId(), title, day, focus: false } },
      i === plan.length - 1 ? { message: `Đã tạo ${plan.length} việc cho thứ Hai ${formatDay(day)}.`, undo: plan.length === 1 } : undefined));
  };
  const older = [...state.reviews].sort((a, b) => b.id.localeCompare(a.id));

  return <div>
    <PageHeader title="Nhìn lại tuần" description="Vài phút nhìn lại để tuần tới nhẹ hơn.">
      <WeekStepper onStep={(days) => go(shiftDay(monday, days))} last={monday >= thisWeek}>
        <p className={header.span} aria-live="polite"><b>{monday === thisWeek ? "Tuần này" : monday === lastWeek ? "Tuần trước" : "Tuần"}</b><span>{span(monday)}</span></p>
      </WeekStepper>
    </PageHeader>
    <div className={styles.columns}>
      <div className={styles.column}>
        <section aria-labelledby="review-stats" className={styles.section}>
          <h2 id="review-stats" className="visually-hidden">Số liệu của tuần</h2>
          <dl className={styles.stats}>
            <div><dt>Việc xong</dt><dd>{stats.tasksDone.length}</dd></div>
            {SHOW_MILESTONES && <div><dt>Chặng xong</dt><dd>{stats.milestonesDone.length}</dd></div>}
            <div><dt>Thói quen</dt><dd>{habitPercent === null ? "Chưa có" : `${habitPercent}%`}</dd></div>
          </dl>
          <WeekChart monday={monday} />
          {stats.metrics.length > 0 && <ul role="list" className={styles.metrics}>
            {stats.metrics.map(({ goal, from, to }) => <li key={goal.id}>
              <span>{goal.title}</span>
              <b>{formatNumber(from)} → {formatNumber(to)} {goal.metric!.unit}</b>
            </li>)}
          </ul>}
        </section>

        <form className={styles.form} onSubmit={(event) => { event.preventDefault(); save(); }}>
          {QUESTIONS.map((question, i) => <Textarea key={question} label={question} rows={3} maxLength={2000} value={answers[i]}
            onChange={(event) => write(i, event.target.value)} />)}
          <Button variant="ghost" size="sm" className={styles.toTasks} disabled={!plan.length} onClick={makeTasks}
            aria-label="Tạo việc từ câu Tuần tới đổi gì">
            <Plus size={16} aria-hidden="true" />Tạo việc cho tuần tới
          </Button>
          <Button type="submit" fullWidth disabled={!dirty}>{stored ? "Lưu thay đổi" : "Lưu tuần"}</Button>
          {stored && !dirty && <p className={styles.muted}>Đã lưu. Sửa chữ để lưu lại.</p>}
        </form>
      </div>

      {older.length > 0 && <section aria-labelledby="review-older" className={styles.section}>
        <h2 id="review-older" className={styles.heading}>Các tuần đã nhìn lại</h2>
        <ul role="list" className={styles.older}>
          {older.map((review) => <li key={review.id}>
            <button type="button" className={styles.olderItem} aria-current={review.id === monday || undefined} onClick={() => go(review.id)}>
              <b>{span(review.id)}</b>
              <span className={styles.muted}>{review.answers.find(Boolean) ?? "Chưa ghi gì"}</span>
            </button>
          </li>)}
        </ul>
      </section>}
    </div>
  </div>;
}

/** Seven columns, Monday to Sunday: habits recorded and tasks finished each day. */
function WeekChart({ monday }: { monday: Day }) {
  const { state } = useStore();
  const week = weekActivity(state, monday);
  const most = Math.max(5, ...week.map((entry) => entry.tasks + entry.habits));
  const sum = (key: "tasks" | "habits") => week.reduce((total, entry) => total + entry[key], 0);
  return <>
    <ol role="list" className={styles.chart}>
      {week.map((entry) => <li key={entry.day}>
        <span className={styles.bar} aria-hidden="true">
          <i className={styles.tasks} style={{ height: `${entry.tasks / most * 100}%` }} />
          <i className={styles.habits} style={{ height: `${entry.habits / most * 100}%` }} />
        </span>
        {weekdayName(weekdayOf(entry.day))}
        <span className="visually-hidden">: {entry.habits} thói quen, {entry.tasks} việc xong</span>
      </li>)}
    </ol>
    <p className={styles.legend}><span><i className={styles.habits} />{sum("habits")} lần thói quen</span><span><i className={styles.tasks} />{sum("tasks")} việc xong</span></p>
  </>;
}
