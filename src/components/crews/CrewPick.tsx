"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { Face } from "@/components/friends/Face";
import { AddButton, Button } from "@/components/ui";
import rows from "@/components/ui/Rows.module.css";
import type { Crew } from "@/store/crews";
import { isHabitDue, tasksOn } from "@/store/model";
import { useNet, useStore } from "@/store/StoreProvider";
import styles from "./Crews.module.css";
import type { crewLook } from "./look";

/** What the user does today, from their own habits and tasks. The group sees only what is picked. */
export function CrewPick({ crew, look, done }: { crew: Crew; look: ReturnType<typeof crewLook>; done: () => void }) {
  const { state, today, openSheet, fail } = useStore();
  const { crews } = useNet();
  const [busy, setBusy] = useState<"ready" | "rest" | null>(null);
  const mine = [
    ...state.habits.filter((habit) => isHabitDue(habit, today) || habit.log.includes(today)).map((habit) => ({ id: habit.id, title: habit.title, kind: "Thói quen", done: habit.log.includes(today) })),
    ...tasksOn(state, today, today).map((task) => ({ id: task.id, title: task.title, kind: "Việc hôm nay", done: !!task.doneAt })),
  ];
  const [here] = useState(() => new Set(mine.map((item) => item.id)));
  const [picks, setPicks] = useState<Record<string, boolean>>({});
  const brought = new Set(look.me.items.map((item) => item.id));
  // Habits of last time are picked again, and so is a task just added from here.
  const isOn = (id: string) => brought.has(id) || (picks[id] ?? (!here.has(id) || (!brought.size && state.habits.some((habit) => habit.id === id) && !!crew.before?.items.some((item) => item.id === id))));
  const picked = mine.filter((item) => isOn(item.id) && !brought.has(item.id));
  const send = async (what: "ready" | "rest") => {
    if (what === "ready" && !picked.length) return fail("Chọn ít nhất một việc nhé.");
    setBusy(what);
    const problem = await crews.send({ crew: crew.id, ...(what === "rest" ? { rest: true } : { ready: picked.map(({ id, title, done: over }) => ({ id, title, done: over })) }) });
    setBusy(null);
    if (problem) fail(problem); else done();
  };
  return <div className={styles.pick}>
    <section aria-labelledby="mine">
      <div className={rows.sectionHead}><h2 id="mine" className={rows.heading}>Hôm nay bạn làm gì</h2><span className={rows.count}>{picked.length > 0 && `đã chọn ${picked.length}`}</span><AddButton label="Thêm việc khác" onClick={() => openSheet({ kind: "add", tab: "task", day: today })} /></div>
      <ul role="list" className={styles.picker}>{mine.map(({ id, title, kind }) => <li key={id}>
        <button type="button" className={rows.open} aria-pressed={isOn(id)} disabled={brought.has(id)} onClick={() => setPicks((shown) => ({ ...shown, [id]: !isOn(id) }))}>
          <span className={rows.mark} data-done={isOn(id) || undefined}>{isOn(id) && <Check size={13} strokeWidth={3} aria-hidden="true" />}</span>
          <span className={rows.rowText}><span className={rows.rowTitle}>{title}</span><span className={rows.muted}>{brought.has(id) ? "Đã báo nhóm" : kind}</span></span>
        </button>
      </li>)}</ul>
      {!mine.length && <p className={rows.muted}>Hôm nay chưa có việc hay thói quen nào. Thêm một việc nhé.</p>}
    </section>
    {!brought.size && <section aria-labelledby="group">
      <h2 id="group" className={rows.heading}>Cả nhóm</h2>
      <ul role="list" className={styles.group}>{look.mates.map((mate) => <li key={mate.key} data-off={!mate.items.length || undefined}>
        <Face name={mate.mine ? undefined : mate.name} size={46} /><b>{mate.mine ? "Bạn" : mate.name}</b><small>{mate.items.length ? `${mate.items.length} việc` : mate.rest ? "Nghỉ" : "Đang chọn"}</small>
      </li>)}</ul>
    </section>}
    <div className={styles.go}>
      <Button variant="highlight" fullWidth loading={busy === "ready"} disabled={busy === "rest"} onClick={() => void send("ready")}><Check size={18} aria-hidden="true" />{brought.size ? "Thêm vào hôm nay" : "Sẵn sàng"}</Button>
      <Button variant="ghost" fullWidth loading={busy === "rest"} disabled={busy === "ready"} onClick={() => look.choosing ? void send("rest") : done()}>{look.choosing ? "Hôm nay nghỉ" : "Thôi"}</Button>
    </div>
  </div>;
}
