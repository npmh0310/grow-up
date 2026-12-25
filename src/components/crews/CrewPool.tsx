"use client";

import { Pencil, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button, Dialog, IconButton, Input } from "@/components/ui";
import rows from "@/components/ui/Rows.module.css";
import type { Crew } from "@/store/crews";
import { formatNumber } from "@/store/model";
import { useNet, useStore } from "@/store/StoreProvider";
import styles from "./Crews.module.css";

const number = (typed: string) => Number(typed.trim().replace(",", ".") || NaN);

/** A goal the group adds up to in one week. It has nothing to do with the flame. */
export function CrewPool({ crew }: { crew: Crew }) {
  const [open, setOpen] = useState<"goal" | "give" | null>(null);
  const { pool } = crew, givers = crew.mates.filter((mate) => mate.gave > 0), sum = givers.reduce((total, mate) => total + mate.gave, 0);
  const mine = crew.mates.find((mate) => mate.mine)!.gave;
  return <section className={styles.pool} aria-labelledby="pool">
    {pool ? <>
      <div className={rows.sectionHead}><h2 id="pool" className={rows.heading}>{pool.title} {formatNumber(pool.goal)}{pool.unit} tuần này</h2><IconButton size="sm" label="Sửa mục tiêu chung" icon={<Pencil size={15} />} onClick={() => setOpen("goal")} /><span className={styles.sum}>{formatNumber(sum)}/{formatNumber(pool.goal)}{pool.unit}</span></div>
      <div className={styles.share} aria-hidden="true">{givers.map((mate) => <i key={mate.key} style={{ flexGrow: mate.gave }} />)}<i data-rest style={{ flexGrow: Math.max(0, pool.goal - sum) }} /></div>
      <p className={rows.muted}>{givers.length ? givers.map((mate) => `${mate.mine ? "Bạn" : mate.name} ${formatNumber(mate.gave)}${pool.unit}`).join(", ") : "Chưa ai góp"}</p>
      <Button size="sm" variant="soft" onClick={() => setOpen("give")}><Plus size={16} aria-hidden="true" />Góp thêm</Button>
    </> : <><h2 id="pool" className="visually-hidden">Mục tiêu chung</h2><Button size="sm" variant="ghost" className={styles.plain} onClick={() => setOpen("goal")}><Plus size={16} aria-hidden="true" />Mục tiêu chung tuần này</Button></>}
    <Dialog open={open === "goal"} onOpenChange={() => setOpen(null)} title="Mục tiêu chung" description="Cả nhóm cộng dồn trong tuần, không ảnh hưởng tới chuỗi."><GoalForm crew={crew} close={() => setOpen(null)} /></Dialog>
    {pool && <Dialog open={open === "give"} onOpenChange={() => setOpen(null)} title={pool.title} description="Ghi tổng tuần này của bạn, gồm cả phần vừa làm."><GiveForm crew={crew} unit={pool.unit} mine={mine} close={() => setOpen(null)} /></Dialog>}
  </section>;
}

function useSend(close: () => void) {
  const { fail } = useStore();
  const { crews } = useNet();
  const [busy, setBusy] = useState(false);
  return { busy, send: async (body: Record<string, unknown>) => {
    setBusy(true);
    const problem = await crews.send(body);
    setBusy(false);
    if (problem) fail(problem); else close();
  } };
}

function GoalForm({ crew, close }: { crew: Crew; close: () => void }) {
  const { fail } = useStore();
  const { busy, send } = useSend(close);
  const [title, setTitle] = useState(crew.pool?.title ?? "");
  const [goal, setGoal] = useState(crew.pool ? String(crew.pool.goal) : "");
  const [unit, setUnit] = useState(crew.pool?.unit ?? "");
  const [tried, setTried] = useState(false);
  const wrong = { title: !title.trim(), goal: !Number.isInteger(number(goal)) || number(goal) < 1, unit: !unit.trim() };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (wrong.title || wrong.goal || wrong.unit) return fail("Điền đủ tên, số tròn và đơn vị nhé.");
    if (!busy) void send({ crew: crew.id, pool: { title: title.trim(), goal: number(goal), unit: unit.trim() } });
  };
  const bad = (field: keyof typeof wrong) => tried && wrong[field] && "Còn thiếu";
  return <form noValidate className={styles.form} onSubmit={submit}>
    <Input label="Cùng làm gì" placeholder="Cùng chạy" value={title} maxLength={60} error={bad("title")} autoComplete="off" onChange={(event) => setTitle(event.target.value)} />
    <div className={styles.two}>
      <Input label="Bao nhiêu" placeholder="20" inputMode="numeric" value={goal} maxLength={7} error={bad("goal")} autoComplete="off" onChange={(event) => setGoal(event.target.value)} />
      <Input label="Đơn vị" placeholder="km" value={unit} maxLength={12} error={bad("unit")} autoComplete="off" onChange={(event) => setUnit(event.target.value)} />
    </div>
    <Button type="submit" fullWidth loading={busy}>Lưu</Button>
    {crew.pool && <Button variant="ghost" fullWidth disabled={busy} onClick={() => void send({ crew: crew.id, pool: null })}>Bỏ mục tiêu này</Button>}
  </form>;
}

function GiveForm({ crew, unit, mine, close }: { crew: Crew; unit: string; mine: number; close: () => void }) {
  const { fail } = useStore();
  const { busy, send } = useSend(close);
  const [typed, setTyped] = useState(mine ? String(mine).replace(".", ",") : "");
  const [error, setError] = useState<string | null>(null);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const amount = number(typed);
    if (!(amount >= 0 && amount <= 1_000_000)) { setError("Nhập một số nhé."); return fail("Nhập một số nhé."); }
    if (!busy) void send({ crew: crew.id, give: amount });
  };
  return <form noValidate className={styles.form} onSubmit={submit}>
    <Input label={`Tổng tuần này (${unit})`} inputMode="decimal" value={typed} error={error} maxLength={9} autoComplete="off" data-autofocus onChange={(event) => { setTyped(event.target.value); setError(null); }} />
    <Button type="submit" fullWidth loading={busy}>Lưu</Button>
  </form>;
}
