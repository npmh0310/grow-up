"use client";

import { ItemIcon } from "@/components/ui/ItemIcon";
import { Pause, Play, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button, Input, Select } from "@/components/ui";
import { formatDay, habitRate, habitStreak, isHabitDue, isPaused, mondayOf, SHOW_LINKS, shiftDay, weekdayName, type Habit } from "@/store/model";
import { useStore } from "@/store/StoreProvider";
import { titleError } from "@/store/validate";
import rows from "@/components/ui/Rows.module.css";
import { HabitYear } from "./HabitYear";
import { IconPicker, NO_DAYS, WEEK, WeekPicker } from "./HabitFields";
import styles from "./Sheets.module.css";

/** Edit a habit: schedule, history, pause and delete. New ones come from TaskForm. */
export function HabitForm({ habit }: { habit: Habit }) {
  const { state, today, act, closeSheet, fail } = useStore();
  const [title, setTitle] = useState(habit.title);
  const [icon, setIcon] = useState(habit.icon);
  const [weekdays, setWeekdays] = useState(habit.weekdays ?? WEEK);
  const [goalId, setGoalId] = useState(habit.goalId ?? "");
  const [steps, setSteps] = useState(habit.steps ? String(habit.steps.min) : "");
  const [error, setError] = useState<string | null>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = titleError(title, 60);
    setError(problem);
    if (problem) return fail(problem);
    if (!weekdays.length) return fail(NO_DAYS);
    const min = Number(steps.replace(/\D/g, ""));
    // shortcut: a new schedule also re-reads past days, store dated schedules when history must keep the old one.
    const item: Habit = {
      ...habit, title: title.trim(), icon, weekdays: weekdays.length === 7 ? undefined : weekdays, goalId: goalId || undefined,
      steps: min ? { min, from: habit.steps?.from ?? today } : undefined,
    };
    act({ type: "put", list: "habits", item }, { message: "Đã lưu thói quen." });
    closeSheet();
  };

  return <form onSubmit={submit} noValidate className={styles.form}>
    <HabitHistory habit={habit} />
    <Input label="Tên thói quen" value={title} error={error} maxLength={60} autoComplete="off"
      onChange={(event) => { setTitle(event.target.value); setError(null); }} />
    <IconPicker value={icon} onChange={setIcon} />
    <fieldset className={styles.group}>
      <legend>Lặp lại</legend>
      <WeekPicker value={weekdays} onChange={setWeekdays} />
    </fieldset>
    <div className={styles.group}>
      <Input label="Tự tick khi đi đủ số bước" value={steps} inputMode="numeric" maxLength={7} autoComplete="off" placeholder="Ví dụ: 8000" onChange={(event) => setSteps(event.target.value)} />
      <p className={styles.muted}>Để trống nếu bạn tự tick. Cần nối iPhone một lần trong Cá nhân → Số bước từ iPhone.</p>
    </div>
    {SHOW_LINKS && state.goals.length > 0 && <Select label="Thuộc mục tiêu" value={goalId} onChange={(event) => setGoalId(event.target.value)}>
      <option value="">Không gắn mục tiêu</option>
      {state.goals.filter((goal) => goal.status === "active" || goal.id === goalId).map((goal) => <option key={goal.id} value={goal.id}>{goal.title}</option>)}
    </Select>}
    <Button type="submit" fullWidth>Lưu</Button>
    <div className={styles.row}>
      <Button variant="secondary" onClick={() => {
        const paused = isPaused(habit, today);
        const pauses = paused
          ? habit.pauses!.map((span) => span.to ? span : { ...span, to: today })
          : [...(habit.pauses ?? []), { from: today }];
        act({ type: "put", list: "habits", item: { ...habit, pauses } }, { message: paused ? "Đã tiếp tục thói quen." : "Đã tạm dừng, chuỗi ngày được giữ.", undo: true });
        closeSheet();
      }}>{isPaused(habit, today) ? <><Play size={16} aria-hidden="true" />Tiếp tục</> : <><Pause size={16} aria-hidden="true" />Tạm dừng</>}</Button>
      <Button variant="ghost" className={styles.danger} onClick={() => { act({ type: "remove", list: "habits", id: habit.id }, { message: `Đã xóa “${habit.title}” và lịch sử của nó.`, undo: true }); closeSheet(); }}>
        <Trash2 size={16} aria-hidden="true" />Xóa
      </Button>
    </div>
  </form>;
}

/** Last five weeks, where past due days can be corrected, or the whole year at a glance. */
function HabitHistory({ habit }: { habit: Habit }) {
  const { today, act } = useStore();
  const rate = habitRate(habit, shiftDay(today, -27), today);
  const start = shiftDay(mondayOf(today), -28);
  const [year, setYear] = useState(false);
  return <section aria-label="Lịch sử" className={styles.group}>
    <div className={styles.stats}>
      <p className={styles.stat}><b><ItemIcon icon="🔥" size={20} /> {habitStreak(habit, today)}</b>lần liền theo lịch</p>
      <p className={styles.stat}><b>{rate.due ? `${Math.round((rate.done / rate.due) * 100)}%` : "–"}</b>{rate.due ? `${rate.done}/${rate.due} lần trong 28 ngày` : "Chưa có dữ liệu"}</p>
    </div>
    <div className={rows.segments}>
      {([[false, "5 tuần"], [true, "Cả năm"]] as const).map(([value, label]) =>
        <button key={label} type="button" className={rows.segment} aria-pressed={year === value} onClick={() => setYear(value)}>{label}</button>)}
    </div>
    {year ? <HabitYear habit={habit} /> : <><div className={styles.calendar}>
      {WEEK.map((day) => <span key={day} aria-hidden="true">{weekdayName(day)}</span>)}
      {Array.from({ length: 35 }, (_, i) => shiftDay(start, i)).map((day) => {
        const done = habit.log.includes(day);
        return <button key={day} type="button" className={styles.day} aria-pressed={done} disabled={day > today || (!done && !isHabitDue(habit, day))}
          aria-label={formatDay(day, { weekday: "long", day: "numeric", month: "numeric" })}
          onClick={() => act({ type: "toggleHabit", id: habit.id, day, today })}>{Number(day.slice(8))}</button>;
      })}
    </div>
    <p className={styles.muted}>Chạm một ngày đã qua để sửa ghi nhận.</p></>}
  </section>;
}
