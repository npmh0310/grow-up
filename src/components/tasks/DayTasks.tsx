"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { Section } from "@/components/ui";
import styles from "@/components/ui/Rows.module.css";
import { tasksOn, type Day } from "@/store/model";
import { useStore } from "@/store/StoreProvider";
import { TaskRow } from "./TaskRow";

/** Every task of one day in one list: important, the rest, then what is done. `max` shortens it with a link to the whole day. */
export function DayTasks({ day, max = Infinity }: { day: Day; max?: number }) {
  const { state, today, openSheet } = useStore();
  const tasks = tasksOn(state, day, today).sort((a, b) => Number(!!a.doneAt) - Number(!!b.doneAt) || Number(b.focus) - Number(a.focus));
  const past = day < today;
  return <Section id="day-tasks" title="Việc" done={day > today ? undefined : tasks.filter((task) => task.doneAt).length} count={tasks.length}
    more={!past && <button type="button" className={styles.more} aria-label="Thêm việc" onClick={() => openSheet({ kind: "add", tab: "task", day })}><Plus size={15} strokeWidth={2.4} aria-hidden="true" />Thêm</button>}>
    {tasks.length === 0
      ? <div className={styles.empty}><p className={styles.muted}>{past ? "Ngày này không ghi việc nào xong." : "Chưa có việc nào."}</p></div>
      : <ul role="list" aria-labelledby="day-tasks">{tasks.slice(0, max).map((task) => <TaskRow key={task.id} task={task} planOnly={day > today} />)}</ul>}
    {tasks.length > max && <Link href="/preview/today" className={styles.more} aria-label="Xem tất cả việc">Xem tất cả</Link>}
  </Section>;
}
