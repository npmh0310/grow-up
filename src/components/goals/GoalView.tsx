"use client";

import { ItemIcon } from "@/components/ui/ItemIcon";
import { ArrowDown, ArrowUp, Check, CheckCircle2, MoreHorizontal, Pause, Pencil, Play, Plus, Star, Trash2, Undo2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { HeaderProgress, PageHeader } from "@/components/layout";
import { MetricForm } from "@/components/sheets/MetricForm";
import { TaskRow } from "@/components/tasks/TaskRow";
import {
  Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
  IconButton, Input, TextLink,
} from "@/components/ui";
import {
  currentMilestone, formatNumber, goalProgress, habitStreak, metricLogsOf, milestonesOf, newId, priorityGoal, relativeDay, scheduleLabel, SHOW_LINKS, SHOW_MILESTONES,
  type Goal, type Milestone,
} from "@/store/model";
import { useStore } from "@/store/StoreProvider";
import { titleError } from "@/store/validate";
import { Together } from "./Together";
import styles from "./Goals.module.css";

/** Goal page: progress and measurements; tasks and habits only with SHOW_LINKS. */
export function GoalView({ id }: { id: string }) {
  const { state } = useStore();
  const goal = state.goals.find((entry) => entry.id === id);
  if (!goal) return <div>
    <PageHeader title="Không tìm thấy mục tiêu này" description="Có thể nó đã bị xóa hoặc đường dẫn bị sai." />
    <TextLink href="/nam-nay">Về Năm nay</TextLink>
  </div>;
  return <>
    <GoalHead goal={goal} />
    <Together goal={goal} />
    {SHOW_LINKS
      ? <div className={styles.split}>
          {SHOW_MILESTONES ? <Route goal={goal} /> : <GoalTasks goal={goal} />}
          <div className={styles.side}>
            {SHOW_MILESTONES && <LooseTasks goal={goal} />}
            <GoalHabits goal={goal} />
            {goal.metric && <MetricHistory goal={goal} />}
          </div>
        </div>
      : goal.metric && <MetricHistory goal={goal} />}
  </>;
}

function GoalHead({ goal }: { goal: Goal }) {
  const { state, act, openSheet } = useStore();
  const router = useRouter();
  const progress = goalProgress(state, goal);
  const isPriority = priorityGoal(state)?.id === goal.id;
  const setStatus = (status: Goal["status"], message: string, share?: string) => act({ type: "put", list: "goals", item: { ...goal, status } }, { message, undo: true, share });

  const life = SHOW_LINKS ? state.life.find((entry) => entry.id === goal.lifeId) : undefined;
  const finish = () => {
    setStatus("done", "Chúc mừng, đã xong mục tiêu!", goal.title);
    if (life && !life.doneAt) openSheet({ kind: "lifeAsk", id: life.id });
  };

  const menu = <DropdownMenu>
      <DropdownMenuTrigger asChild><IconButton label="Tùy chọn mục tiêu" icon={<MoreHorizontal />} /></DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem icon={<Pencil />} onSelect={() => openSheet({ kind: "goal", id: goal.id })}>Sửa</DropdownMenuItem>
        {goal.status === "active" && <DropdownMenuItem icon={<Pause />} onSelect={() => setStatus("paused", "Đã tạm dừng mục tiêu.")}>Tạm dừng</DropdownMenuItem>}
        {goal.status === "paused" && <DropdownMenuItem icon={<Play />} onSelect={() => setStatus("active", "Đã tiếp tục mục tiêu.")}>Tiếp tục</DropdownMenuItem>}
        {goal.status === "done"
          ? <DropdownMenuItem icon={<Undo2 />} onSelect={() => setStatus("active", "Đã mở lại mục tiêu.")}>Mở lại</DropdownMenuItem>
          : <DropdownMenuItem icon={<CheckCircle2 />} onSelect={finish}>Đánh dấu xong</DropdownMenuItem>}
        <DropdownMenuSeparator />
        <DropdownMenuItem icon={<Trash2 />} tone="danger" hint={SHOW_LINKS ? "Việc và thói quen vẫn được giữ" : undefined} onSelect={() => {
          act({ type: "remove", list: "goals", id: goal.id }, { message: `Đã xóa “${goal.title}”.${SHOW_LINKS ? " Việc và thói quen vẫn còn." : ""}`, undo: true });
          router.push("/nam-nay");
        }}>Xóa mục tiêu</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>;

  return <>
    <PageHeader title={goal.title} description={goal.why} actions={menu}>
      {(goal.metric || SHOW_LINKS) && <HeaderProgress percent={progress.percent}>{`${progress.label} · ${progress.percent}%`}</HeaderProgress>}
    </PageHeader>
    <div className={styles.head}>
      <div className={styles.badges}>
        {isPriority
          ? <span className={styles.priority} data-on><Star size={16} className={styles.star} aria-hidden="true" />Quan trọng</span>
          : goal.status === "active" && <button type="button" className={styles.priority} onClick={() => act({ type: "setPriority", goalId: goal.id }, { message: "Đã đặt làm mục tiêu quan trọng.", undo: true })}>
              <Star size={16} aria-hidden="true" />Đánh dấu quan trọng
            </button>}
        {goal.status !== "active" && <span className={styles.muted}>{goal.status === "paused" ? "Đang tạm dừng" : "Đã xong"} · Năm {goal.year}</span>}
        {life && <span className={styles.muted}>Từ <TextLink href="/100-dieu">100 điều</TextLink>: {life.title}</span>}
      </div>
      <div className={styles.progress}>
        {goal.metric
          ? <div className={styles.progressRow}>
              <span className={styles.muted}>Bắt đầu {formatNumber(goal.metric.start)} · Đích {formatNumber(goal.metric.target)} {goal.metric.unit}<br />Tăng khi bạn ghi số đo</span>
              <Button size="sm" variant="ghost" onClick={() => openSheet({ kind: "metric", goalId: goal.id })}><Plus size={16} aria-hidden="true" />Ghi số đo</Button>
            </div>
          : SHOW_LINKS && <span className={styles.muted}>Tính theo số việc đã xong.</span>}
        {goal.status === "active" && (progress.percent === 100 || (!goal.metric && !SHOW_LINKS)) && <Button fullWidth onClick={finish}><CheckCircle2 size={18} aria-hidden="true" />Đánh dấu xong mục tiêu</Button>}
      </div>
    </div>
  </>;
}

/** Everything to do for the goal, open work first. A new line has no day yet; "Hôm nay" on the row brings it into today. */
function GoalTasks({ goal }: { goal: Goal }) {
  const { state, act } = useStore();
  const all = state.tasks.filter((task) => task.goalId === goal.id);
  const tasks = [...all.filter((task) => !task.doneAt), ...all.filter((task) => task.doneAt)];
  return <section aria-labelledby="goal-tasks" className={styles.section}>
    <h2 id="goal-tasks" className={styles.heading}>Việc cần làm</h2>
    {tasks.length > 0
      ? <ul role="list" className={styles.tasks}>{tasks.map((task) => <TaskRow key={task.id} task={task} hideGoal showDay />)}</ul>
      : <p className={styles.muted}>Ghi ra những việc cần làm để đạt mục tiêu này.</p>}
    <TitleForm label="Thêm việc cho mục tiêu" placeholder="Ví dụ: Mua giày chạy" submitLabel="Thêm" onSave={(title) => {
      act({ type: "put", list: "tasks", item: { id: newId(), title, focus: false, goalId: goal.id } });
      return true;
    }} />
  </section>;
}

function Route({ goal }: { goal: Goal }) {
  const { state, act } = useStore();
  const milestones = milestonesOf(state, goal.id);
  const current = currentMilestone(state, goal.id)?.id;
  return <section aria-labelledby="route" className={styles.section}>
    <h2 id="route" className={styles.heading}>Lộ trình</h2>
    {milestones.length === 0 && <p className={styles.muted}>Chia mục tiêu thành vài chặng, mỗi chặng gồm vài việc.</p>}
    <ol className={styles.route}>
      {milestones.map((entry, index) => <Stage key={entry.id} goal={goal} milestone={entry} current={entry.id === current} first={index === 0} last={index === milestones.length - 1} />)}
    </ol>
    <TitleForm label="Thêm chặng" placeholder="Ví dụ: Chạy liên tục 5km" submitLabel="Thêm" onSave={(title) => {
      act({ type: "put", list: "milestones", item: { id: newId(), goalId: goal.id, title } }, { message: `Đã thêm chặng “${title}”.` });
      return true;
    }} />
  </section>;
}

function Stage({ goal, milestone, current, first, last }: { goal: Goal; milestone: Milestone; current: boolean; first: boolean; last: boolean }) {
  const { state, today, act, openSheet } = useStore();
  const [renaming, setRenaming] = useState(false);
  const tasks = state.tasks.filter((task) => task.milestoneId === milestone.id);
  const done = !!milestone.doneAt;
  return <li className={styles.stage} data-current={current || undefined} data-done={done || undefined}>
    <button type="button" className={styles.tick} aria-pressed={done} aria-label={`Xong chặng: ${milestone.title}`}
      onClick={() => act({ type: "toggleMilestone", id: milestone.id, today }, { message: done ? "Đã mở lại chặng." : "Xong một chặng!", undo: true, share: !done && milestone.title })}>
      <span>{done && <Check size={14} strokeWidth={3} aria-hidden="true" />}</span>
    </button>
    {renaming
      ? <TitleForm label="Tên chặng" initial={milestone.title} submitLabel="Lưu" onCancel={() => setRenaming(false)} onSave={(title) => {
          act({ type: "put", list: "milestones", item: { ...milestone, title } }, { message: "Đã đổi tên chặng." });
          setRenaming(false);
          return true;
        }} />
      : <div className={styles.stageHead}>
          <span className={styles.stageTitle}>{milestone.title}{current && <span className={styles.now}>Đang làm</span>}</span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><IconButton label={`Tùy chọn chặng: ${milestone.title}`} icon={<MoreHorizontal />} /></DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem icon={<Pencil />} onSelect={() => setRenaming(true)}>Đổi tên</DropdownMenuItem>
              <DropdownMenuItem icon={<ArrowUp />} disabled={first} onSelect={() => act({ type: "moveMilestone", id: milestone.id, by: -1 })}>Lên trên</DropdownMenuItem>
              <DropdownMenuItem icon={<ArrowDown />} disabled={last} onSelect={() => act({ type: "moveMilestone", id: milestone.id, by: 1 })}>Xuống dưới</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem icon={<Trash2 />} tone="danger" hint={tasks.length ? "Các việc vẫn ở lại mục tiêu" : undefined}
                onSelect={() => act({ type: "remove", list: "milestones", id: milestone.id }, { message: `Đã xóa chặng “${milestone.title}”.`, undo: true })}>Xóa chặng</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>}
    {tasks.length > 0 && <ul role="list" aria-label={`Việc của chặng ${milestone.title}`} className={styles.tasks}>{tasks.map((task) => <TaskRow key={task.id} task={task} hideGoal showDay />)}</ul>}
    {!done && <Button size="sm" variant="ghost" className={styles.small} aria-label={`Thêm việc cho chặng ${milestone.title}`}
      onClick={() => openSheet({ kind: "add", tab: "task", goalId: goal.id, milestoneId: milestone.id })}>
      <Plus size={16} aria-hidden="true" />Việc
    </Button>}
  </li>;
}

/** One-line title input to add a task, or add or rename a milestone; Escape cancels a rename. */
function TitleForm({ label, initial = "", placeholder, submitLabel, onSave, onCancel }: {
  label: string; initial?: string; placeholder?: string; submitLabel: string; onSave: (title: string) => boolean; onCancel?: () => void;
}) {
  const { fail } = useStore();
  const [title, setTitle] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = titleError(title);
    setError(problem);
    if (problem) fail(problem);
    else if (onSave(title.trim())) setTitle("");
  };
  return <form onSubmit={submit} noValidate className={styles.inline}>
    <Input label={label} value={title} error={error} maxLength={120} autoComplete="off" placeholder={placeholder} autoFocus={!!onCancel}
      onChange={(event) => { setTitle(event.target.value); setError(null); }} onKeyDown={(event) => { if (event.key === "Escape" && onCancel) onCancel(); }}
      suffix={<IconButton type="submit" size="sm" label={submitLabel} icon={onCancel ? <Check /> : <Plus />} />} />
    {onCancel && <IconButton label="Hủy đổi tên" icon={<X />} onClick={onCancel} />}
  </form>;
}

function LooseTasks({ goal }: { goal: Goal }) {
  const { state, openSheet } = useStore();
  const tasks = state.tasks.filter((task) => task.goalId === goal.id && !task.milestoneId);
  return <section aria-labelledby="loose" className={styles.section}>
    <div className={styles.heading}><h2 id="loose">Việc khác</h2>
      <Button size="sm" variant="ghost" onClick={() => openSheet({ kind: "add", tab: "task", goalId: goal.id })}><Plus size={16} aria-hidden="true" />Việc</Button>
    </div>
    {tasks.length ? <ul role="list" className={styles.tasks}>{tasks.map((task) => <TaskRow key={task.id} task={task} hideGoal showDay />)}</ul>
      : <p className={styles.muted}>Việc không thuộc chặng nào sẽ nằm ở đây.</p>}
  </section>;
}

function GoalHabits({ goal }: { goal: Goal }) {
  const { state, today, openSheet } = useStore();
  const habits = state.habits.filter((habit) => habit.goalId === goal.id);
  return <section aria-labelledby="habits" className={styles.section}>
    <div className={styles.heading}><h2 id="habits">Thói quen</h2>
      <Button size="sm" variant="ghost" onClick={() => openSheet({ kind: "add", tab: "habit", goalId: goal.id })}><Plus size={16} aria-hidden="true" />Thói quen</Button>
    </div>
    {habits.length ? <ul role="list" className={styles.list}>
      {habits.map((habit) => {
        const streak = habitStreak(habit, today);
        return <li key={habit.id}><button type="button" className={styles.rowButton} onClick={() => openSheet({ kind: "habit", id: habit.id })}>
          <ItemIcon icon={habit.icon} size={22} />
          <span className={styles.goalText}><span className={styles.goalTitle}>{habit.title}</span>
            <span className={styles.meta}><span>{scheduleLabel(habit)}</span>{streak > 0 && <span><ItemIcon icon="🔥" size={14} /> {streak} lần liền</span>}</span></span>
        </button></li>;
      })}
    </ul> : <p className={styles.muted}>Thói quen giúp bạn giữ nhịp. Tiến độ mục tiêu tính riêng.</p>}
  </section>;
}

function MetricHistory({ goal }: { goal: Goal }) {
  const { state, today } = useStore();
  const [all, setAll] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const logs = metricLogsOf(state, goal.id);
  return <section aria-labelledby="metrics" className={styles.section}>
    <h2 id="metrics" className={styles.heading}>Lịch sử số đo</h2>
    {logs.length ? <ul role="list" className={styles.list}>
      {(all ? logs : logs.slice(0, 5)).map((log) => <li key={log.id}>
        {editing === log.id
          ? <div className={styles.editing}><MetricForm goal={goal} log={log} onDone={() => setEditing(null)} /></div>
          : <button type="button" className={styles.rowButton} aria-label={`Sửa số đo ${relativeDay(log.day, today)}: ${formatNumber(log.value)} ${goal.metric!.unit}`} onClick={() => setEditing(log.id)}>
              <span className={styles.goalText}><span>{relativeDay(log.day, today)}</span>{log.note && <span className={styles.meta}><span>{log.note}</span></span>}</span>
              <span className={styles.value}>{formatNumber(log.value)} {goal.metric!.unit}</span>
            </button>}
      </li>)}
    </ul> : <p className={styles.muted}>Chưa có số đo nào. Ghi lần đầu để thấy mình đi được bao xa.</p>}
    {logs.length > 5 && <Button size="sm" variant="ghost" className={styles.small} onClick={() => setAll(!all)}>{all ? "Thu gọn" : `Xem tất cả (${logs.length})`}</Button>}
  </section>;
}
