"use client";

import { Check, Trash2, Undo2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button, Checkbox, Input, Select, Textarea } from "@/components/ui";
import { focusCount, MAX_FOCUS, milestonesOf, newId, SHOW_LINKS, weekdayOf, type Day, type Habit, type Task } from "@/store/model";
import { useStore } from "@/store/StoreProvider";
import { titleError } from "@/store/validate";
import { ICONS, IconPicker, NO_DAYS, WeekPicker } from "./HabitFields";
import { DayPicker } from "./DayPicker";
import rows from "@/components/ui/Rows.module.css";
import styles from "./Sheets.module.css";

/** Edit form with `task`. Without it, the one add form: no repeat makes a task, a repeat makes a habit. */
export function TaskForm({ task, goalId: presetGoal, milestoneId: presetMilestone, day: presetDay, repeats = false }: { task?: Task; repeats?: boolean; goalId?: string; milestoneId?: string; day?: Day }) {
  const { state, today, act, closeSheet, fail } = useStore();
  const [title, setTitle] = useState(task?.title ?? "");
  const [note, setNote] = useState(task?.note ?? "");
  const [goalId, setGoalId] = useState(task ? task.goalId ?? "" : presetGoal ?? "");
  const [milestoneId, setMilestoneId] = useState(task ? task.milestoneId ?? "" : presetMilestone ?? "");
  const [day, setDay] = useState<Day | "">(task ? task.day ?? "" : presetDay ?? today);
  const [focus, setFocus] = useState(task?.focus ?? false);
  const [repeat, setRepeat] = useState<"none" | "daily" | "days">(repeats ? "daily" : "none");
  const [weekdays, setWeekdays] = useState([weekdayOf(today)]);
  const [icon, setIcon] = useState(ICONS[0]);
  const [error, setError] = useState<string | null>(null);

  const milestones = goalId ? milestonesOf(state, goalId) : [];
  const forToday = !!day && day <= today;
  // An already chosen task keeps its place, it does not count against itself.
  const focusFull = !task?.focus && focusCount(state, today) >= MAX_FOCUS;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const habit = repeat !== "none";
    const problem = titleError(title, habit ? 60 : 120);
    setError(problem);
    if (problem) return fail(problem);
    if (repeat === "days" && !weekdays.length) return fail(NO_DAYS);
    if (habit) {
      const item: Habit = { id: newId(), title: title.trim(), icon, weekdays: repeat === "daily" || weekdays.length === 7 ? undefined : weekdays, goalId: goalId || undefined, since: today, log: [] };
      act({ type: "put", list: "habits", item }, { message: `Đã thêm thói quen “${item.title}”.` });
      closeSheet();
      return;
    }
    const item: Task = {
      id: task?.id ?? newId(), title: title.trim(), note: note.trim() || undefined, day: day || undefined, doneAt: task?.doneAt,
      focus: focus && forToday && !focusFull, goalId: goalId || undefined, milestoneId: milestoneId || undefined,
    };
    act({ type: "put", list: "tasks", item }, { message: task ? "Đã lưu việc." : `Đã thêm “${item.title}”.` });
    closeSheet();
  };

  return <form onSubmit={submit} noValidate className={styles.form}>
    <Input label="Tên việc" className={styles.name} value={title} error={error} maxLength={120} autoComplete="off" placeholder="Việc cần làm"
      onChange={(event) => { setTitle(event.target.value); setError(null); }} data-autofocus={task ? undefined : ""} />
    {!task && <div className={rows.segments} role="group" aria-label="Lặp lại">
      {([["none", "Một lần"], ["daily", "Hằng ngày"], ["days", "Theo thứ"]] as const).map(([value, label]) =>
        <button key={value} type="button" className={rows.segment} aria-pressed={repeat === value} onClick={() => { setRepeat(value); setError(null); }}>{label}</button>)}
    </div>}
    {repeat === "none" && <DayPicker value={day} today={today} onChange={setDay} />}
    {repeat === "days" && <WeekPicker value={weekdays} onChange={setWeekdays} />}
    {repeat !== "none" && <IconPicker value={icon} onChange={setIcon} />}
    {SHOW_LINKS && state.goals.length > 0 && <Select label="Thuộc mục tiêu" value={goalId} onChange={(event) => { setGoalId(event.target.value); setMilestoneId(""); }}>
      <option value="">Không gắn mục tiêu</option>
      {state.goals.filter((goal) => goal.status === "active" || goal.id === goalId).map((goal) => <option key={goal.id} value={goal.id}>{goal.title}</option>)}
    </Select>}
    {repeat === "none" && milestones.length > 0 && <Select label="Chặng" value={milestoneId} onChange={(event) => setMilestoneId(event.target.value)}>
      <option value="">Không gắn chặng</option>
      {milestones.map((entry) => <option key={entry.id} value={entry.id}>{entry.title}</option>)}
    </Select>}
    {task && forToday && !task.doneAt && <Checkbox label="Quan trọng" disabled={focusFull} checked={focus && !focusFull} onChange={(event) => setFocus(event.target.checked)}
      hint={focusFull ? `Đã đủ ${MAX_FOCUS} việc quan trọng hôm nay.` : `Tối đa ${MAX_FOCUS} việc mỗi ngày.`} />}
    {task && <Textarea label="Ghi chú" rows={3} maxLength={2000} value={note} onChange={(event) => setNote(event.target.value)} />}
    <Button type="submit" fullWidth>{task ? "Lưu" : "Thêm"}</Button>
    {task && <div className={styles.row}>
      <Button variant="secondary" onClick={() => { act({ type: "toggleTask", id: task.id, today }, { message: task.doneAt ? "Đã mở lại việc." : "Xong một việc!", undo: true, share: !task.doneAt && task.title }); closeSheet(); }}>
        {task.doneAt ? <><Undo2 size={16} aria-hidden="true" />Mở lại</> : <><Check size={16} aria-hidden="true" />Đánh dấu xong</>}
      </Button>
      <Button variant="ghost" className={styles.danger} onClick={() => { act({ type: "remove", list: "tasks", id: task.id }, { message: `Đã xóa “${task.title}”.`, undo: true }); closeSheet(); }}>
        <Trash2 size={16} aria-hidden="true" />Xóa việc
      </Button>
    </div>}
  </form>;
}
