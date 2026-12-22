"use client";

import { useDailyActivity } from "@/components/activity/DailyActivity";

import { Check, ChevronDown, Flame, ListTodo, Plus, Target, CircleCheck } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { PageHeader } from "@/components/layout";
import { TaskRow } from "@/components/tasks/TaskRow";
import { summarize, validateTitle, type Destination } from "@/components/tasks/todayState";
import { Button, Checkbox, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, EmptyState, InlineAlert, Input, ProgressBar, Select, Skeleton } from "@/components/ui";
import { MAX_FOCUS, demoTasks, makeLongTasks } from "@/fixtures/today";
import styles from "./Today.module.css";
import tile from "@/components/ui/Tile.module.css";

// Inline add form replaced by the shared NewTaskSheet drawer; kept hidden in case it comes back.
const SHOW_INLINE_FORM = false;

type View = "normal" | "empty" | "long" | "loading" | "error";

const views: { id: View; label: string }[] = [
  { id: "normal", label: "Bình thường" },
  { id: "empty", label: "Rỗng" },
  { id: "long", label: "Danh sách dài" },
  { id: "loading", label: "Đang tải" },
  { id: "error", label: "Lỗi tải" },
];

export function TodayView() {
  const { tasks, dispatch, habits, toggleHabit, toggleTask, yearGoals, resultNotice, setRecordGoal, setAddTaskOpen, openTask: openSheet } = useDailyActivity();
  const [view, setView] = useState<View>("normal");
  const [notice, setNotice] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [destination, setDestination] = useState<Destination>("today");
  const [error, setError] = useState<string | null>(null);
  const [destError, setDestError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const nextId = useRef(1);
  const completedSummary = useRef<HTMLElement>(null);
  const titleInput = useRef<HTMLInputElement>(null);

  const stats = summarize(tasks, habits);
  const focusTasks = tasks.filter((t) => t.focus && !t.done);
  const otherTasks = tasks.filter((t) => !t.focus && !t.done);
  const completedTasks = tasks.filter((task) => task.done);
  const ready = view !== "loading" && view !== "error";

  const chooseView = (next: View) => {
    setView(next);
    setRecordGoal(null);
    setNotice(null);
    setAdded(null);
    setError(null);
    setDestError(null);
    if (next === "normal") dispatch({ type: "reset", tasks: demoTasks });
    if (next === "empty") dispatch({ type: "reset", tasks: [] });
    if (next === "long") dispatch({ type: "reset", tasks: makeLongTasks() });
  };

  const complete = (id: string) => {
    const task = tasks.find((entry) => entry.id === id);
    toggleTask(id);
    if (task?.done) setTimeout(() => document.querySelector<HTMLInputElement>(`#task-${id} input`)?.focus());
    else if (task && id !== "t1" && id !== "t3") setTimeout(() => completedSummary.current?.focus());
  };

  const toggleFocus = (id: string) => {
    const task = tasks.find((t) => t.id === id);
    if (task && !task.focus && stats.focusCount >= MAX_FOCUS) {
      setNotice(`Đã đủ ${MAX_FOCUS} việc trọng tâm. Bỏ một việc khỏi danh sách trọng tâm trước khi chọn việc khác.`);
      return;
    }
    setNotice(null);
    dispatch({ type: "toggleFocus", id });
    // The row remounts in the other list, so its menu trigger is gone; move focus to the new one.
    setTimeout(() => document.querySelector<HTMLElement>(`[data-task-menu="${id}"]`)?.focus());
  };

  // Row button is the opener even where clicking doesn't focus it (Safari).
  const openTask = (id: string) => openSheet(id, document.querySelector<HTMLElement>(`[data-task-open="${id}"]`));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = validateTitle(title);
    setError(problem);
    if (problem) return;
    if (destination === "focus" && stats.focusCount >= MAX_FOCUS) {
      return setDestError(`Đã đủ ${MAX_FOCUS} việc trọng tâm. Chọn "Việc hôm nay" hoặc bỏ một việc trọng tâm.`);
    }
    setDestError(null);
    dispatch({ type: "add", id: `new-${nextId.current++}`, title: title.trim(), destination });
    setAdded(`Đã thêm "${title.trim()}" vào ${destination === "focus" ? "việc trọng tâm" : "việc hôm nay"} (chỉ trong phiên xem thử).`);
    setTitle("");
    titleInput.current?.focus();
  };

  return (
    <>
      <PageHeader
        title="Hôm nay"
        illustration="daily"
        description={`${stats.done}/${stats.total} việc xong · ${stats.habitsRecorded}/${habits.length} thói quen`}

      />



      {view === "loading" && <Skeleton lines={6} height={20} label="Đang tải việc hôm nay…" />}
      {view === "error" && (
        <InlineAlert
          tone="danger"
          title="Không tải được việc hôm nay"
          action={<Button size="sm" variant="secondary" onClick={() => chooseView("normal")}>Thử lại</Button>}
        >
          Đây là lỗi giả lập của bản xem thử; chưa có máy chủ nào được gọi.
        </InlineAlert>
      )}

      {ready && (
        <div className={styles.layout}>
          <div className={styles.main}>
            {notice && <InlineAlert tone="warning" title="Chưa thể thêm trọng tâm">{notice}</InlineAlert>}

            <section aria-labelledby="focus-title" className={`${tile.tile} ${tile.butter} ${tile.cut} ${styles.section}`}>
              <span className={tile.cornerChip} aria-hidden="true"><Target size={18} /></span>
              <div className={styles.sectionHead}>
                <h2 id="focus-title">Việc trọng tâm</h2>
                <span className={styles.muted}>{stats.focusCount}/{MAX_FOCUS} việc · xong {stats.focusDone}</span>
              </div>
              {focusTasks.length ? (
                <ul role="list" className={styles.list}>
                  {focusTasks.map((t) => (
                    <TaskRow key={t.id} task={t} onToggleDone={complete} goalTitle={yearGoals.find((goal) => goal.id === t.goalId)?.title} onToggleFocus={toggleFocus} onOpen={openTask} />
                  ))}
                </ul>
              ) : (
                <p className={styles.muted}>Chưa chọn việc trọng tâm. Mở menu của một việc để đặt làm trọng tâm.</p>
              )}
            </section>

            <section aria-labelledby="habit-title" className={`${tile.tile} ${tile.plain} ${tile.cut} ${styles.section}`}>
              <span className={tile.cornerChip} aria-hidden="true"><Flame size={18} /></span>
              <div className={styles.sectionHead}><h2 id="habit-title">Thói quen hôm nay</h2></div>
              <ProgressBar label="Đã ghi nhận" value={stats.habitsRecorded} max={Math.max(habits.length, 1)} valueText={`${stats.habitsRecorded}/${habits.length} thói quen`} />
              <ul role="list" className={styles.habits}>{habits.map((habit) => <li key={habit.id}><Checkbox label={habit.title} hint={habit.schedule} strikeWhenChecked checked={habit.recorded} onChange={() => toggleHabit(habit.id)} /></li>)}</ul>
            </section>
            <p role="status" className={styles.muted}>{resultNotice}</p>
            <section aria-labelledby="tasks-title" className={`${tile.tile} ${tile.plain} ${tile.cut} ${styles.section}`}>
              <span className={tile.cornerChip} aria-hidden="true"><ListTodo size={18} /></span>
              <div className={styles.sectionHead}>
                <h2 id="tasks-title">Việc hôm nay</h2>
              </div>
              <ProgressBar label="Đã hoàn thành hôm nay" value={stats.done} max={Math.max(stats.total, 1)} valueText={`${stats.percent}% · ${stats.done}/${stats.total} việc`} />



              {otherTasks.length ? (
                <ul role="list" className={styles.list}>
                  {otherTasks.map((t) => (
                    <TaskRow key={t.id} task={t} onToggleDone={complete} goalTitle={yearGoals.find((goal) => goal.id === t.goalId)?.title} onToggleFocus={toggleFocus} onOpen={openTask} />
                  ))}
                </ul>
              ) : (
                <EmptyState
                  title={tasks.length ? "Không còn việc nào ngoài trọng tâm" : "Hôm nay chưa có việc nào"}
                  description="Thêm một việc nhỏ để bắt đầu."
                  action={<Button variant="secondary" onClick={() => setAddTaskOpen(true)}>Thêm công việc</Button>}
                />
              )}


            </section>
            <details className={styles.completed}>
              <summary data-completed-summary ref={completedSummary} tabIndex={0}><CircleCheck size={18} aria-hidden="true" />Đã xong · {completedTasks.length} việc</summary>
              <ul role="list" className={styles.list}>{completedTasks.map((t) => <TaskRow key={t.id} task={t} goalTitle={yearGoals.find((goal) => goal.id === t.goalId)?.title} onToggleDone={complete} onToggleFocus={toggleFocus} onOpen={openTask} />)}</ul>
              {completedTasks.length === 0 && <p className={styles.muted}>Chưa có việc nào hoàn thành hôm nay.</p>}
            </details>
            {SHOW_INLINE_FORM && <section aria-label="Thêm việc" className={styles.section}>
              <form id="new-task" tabIndex={-1} onSubmit={submit} noValidate className={styles.form} aria-label="Thêm việc demo">
                <Input
                  ref={titleInput}
                  label="Công việc mới"
                  value={title}
                  error={error}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Đọc 10 trang sách"
                  autoComplete="off"
                />
                <Select label="Thêm vào" value={destination} error={destError} onChange={(e) => { setDestination(e.target.value as Destination); setDestError(null); }}>
                  <option value="today">Việc hôm nay</option>
                  <option value="focus">Việc trọng tâm</option>
                </Select>
                <Button type="submit"><Plus aria-hidden="true" size={18} />Thêm công việc</Button>
              </form>
              <p role="status" className={styles.muted}>{added}</p>
            </section>}
          </div>


        </div>
      )}

      <details className={styles.preview}><summary>Tiện ích bản xem thử</summary><p>Thay đổi chỉ trong phiên, mất khi tải lại. Đổi trạng thái thử sẽ đặt lại danh sách việc.</p>
<DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">Xem thử <ChevronDown size={14} aria-hidden="true" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {views.map((v) => <DropdownMenuItem key={v.id} onSelect={() => chooseView(v.id)}
                icon={view === v.id ? <Check /> : undefined}>{v.label}</DropdownMenuItem>)}
            </DropdownMenuContent>
          </DropdownMenu>
      </details>

    </>
  );
}
