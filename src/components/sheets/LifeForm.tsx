"use client";

import { CheckCircle2, Target, Trash2, Undo2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button, Input, Select, TextLink } from "@/components/ui";
import { PhotoField } from "./PhotoField";
import { AREAS, newId, SHOW_LINKS, type LifeItem } from "@/store/model";
import { useStore } from "@/store/StoreProvider";
import { titleError } from "@/store/validate";
import lifeStyles from "@/components/life/Life.module.css";
import styles from "./Sheets.module.css";

/** Shown when a goal that came from the 100 things is finished: finishing the goal does not settle the thing itself. */
export function LifeAsk({ item }: { item: LifeItem }) {
  const { today, act, closeSheet } = useStore();
  const [memory, setMemory] = useState(item.memory ?? "");
  return <form noValidate className={styles.form} onSubmit={(event) => {
    event.preventDefault();
    act({ type: "put", list: "life", item: { ...item, doneAt: today, memory: memory.trim() || undefined } }, { message: "Tuyệt! Thêm một điều đã làm.", undo: true, share: item.title });
    closeSheet();
  }}>
    <p>Mục tiêu đã xong. Còn điều này trong 100 điều, bạn đã làm được chưa?</p>
    <p><b>{item.title}</b></p>
    <Input label="Ghi một kỷ niệm" value={memory} maxLength={160} autoComplete="off" placeholder="Ví dụ: Lạnh run nhưng đáng" onChange={(event) => setMemory(event.target.value)} />
    <Button type="submit" fullWidth><CheckCircle2 size={16} aria-hidden="true" />Đã làm</Button>
    <Button variant="ghost" fullWidth onClick={closeSheet}>Chưa, để sau</Button>
  </form>;
}

function AreaSelect({ value, own, onChange }: { value: string; /** Kept as a choice even when it is not on the list. */ own?: string; onChange: (area: string) => void }) {
  return <Select label="Lĩnh vực" value={value} onChange={(event) => onChange(event.target.value)}>
    <option value="">Chưa chọn</option>
    {[...new Set([...AREAS, ...(own ? [own] : [])])].map((entry) => <option key={entry} value={entry}>{entry}</option>)}
  </Select>;
}

export function LifeAdd() {
  const { act, closeSheet, fail } = useStore();
  const [title, setTitle] = useState("");
  const [area, setArea] = useState("");
  const [error, setError] = useState<string | null>(null);
  return <form noValidate className={styles.form} onSubmit={(event) => {
    event.preventDefault();
    const problem = titleError(title);
    setError(problem);
    if (problem) return fail(problem);
    act({ type: "put", list: "life", item: { id: newId(), title: title.trim(), area: area || undefined } }, { message: `Đã thêm “${title.trim()}”.` });
    closeSheet();
  }}>
    <Input label="Điều muốn làm" value={title} error={error} maxLength={120} autoComplete="off" placeholder="Ví dụ: Ngắm cực quang" data-autofocus=""
      onChange={(event) => { setTitle(event.target.value); setError(null); }} />
    <AreaSelect value={area} onChange={setArea} />
    <Button type="submit" fullWidth>Thêm</Button>
  </form>;
}

/** Edit a life item, turn it into a goal, mark it lived with a one-line memory, reopen or delete it. */
export function LifeForm({ item }: { item: LifeItem }) {
  const { state, today, act, openSheet, closeSheet, fail } = useStore();
  const [title, setTitle] = useState(item.title);
  const [area, setArea] = useState(item.area ?? "");
  const [memory, setMemory] = useState(item.memory ?? "");
  const [photo, setPhoto] = useState(item.photo);
  const [doneAt, setDoneAt] = useState(item.doneAt ?? "");
  const [error, setError] = useState<string | null>(null);
  const goals = state.goals.filter((goal) => goal.lifeId === item.id);
  const pursuing = goals.some((goal) => goal.status !== "done");

  /** Validated item with the typed name, area and memory; null shows the error. */
  const edited = (): LifeItem | null => {
    const problem = titleError(title);
    setError(problem);
    if (problem) fail(problem);
    return problem ? null : { ...item, title: title.trim(), area: area || undefined, memory: memory.trim() || undefined, photo, doneAt: item.doneAt && (doneAt && doneAt <= today ? doneAt : item.doneAt) };
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = edited();
    if (!next) return;
    act({ type: "put", list: "life", item: next }, { message: "Đã lưu." });
    closeSheet();
  };
  const markDone = () => {
    const next = edited();
    if (!next) return;
    act({ type: "put", list: "life", item: { ...next, doneAt: today } }, { message: "Tuyệt! Thêm một điều đã làm.", undo: true, share: next.title });
    closeSheet();
  };

  return <form onSubmit={submit} noValidate className={styles.form}>
    <Input label="Điều muốn làm" value={title} error={error} maxLength={120} autoComplete="off" onChange={(event) => { setTitle(event.target.value); setError(null); }} />
    <AreaSelect value={area} own={item.area} onChange={setArea} />
    {item.doneAt && <>
      <Input label="Ngày đã làm" type="date" value={doneAt} max={today} onChange={(event) => setDoneAt(event.target.value)} />
      <Input label="Kỷ niệm" value={memory} maxLength={160} autoComplete="off" placeholder="Một dòng để nhớ lại" onChange={(event) => setMemory(event.target.value)} />
      <PhotoField value={photo} onChange={setPhoto} />
    </>}
    <Button type="submit" fullWidth>Lưu</Button>

    {SHOW_LINKS && goals.length > 0 && <section className={styles.group} aria-label="Mục tiêu đã nối">
      <p className={styles.muted}>Mục tiêu đã nối</p>
      <ul role="list" className={lifeStyles.goals}>
        {goals.map((goal) => <li key={goal.id}><TextLink href={`/nam-nay/${goal.id}`} onClick={closeSheet}>{goal.title}{goal.status === "done" ? " (đã xong)" : ""}</TextLink></li>)}
      </ul>
    </section>}

    {!item.doneAt && <div className={lifeStyles.done}>
      {SHOW_LINKS && !pursuing && <Button variant="secondary" fullWidth onClick={() => openSheet({ kind: "add", tab: "goal", lifeId: item.id })}>
        <Target size={16} aria-hidden="true" />Đưa vào Năm nay
      </Button>}
      <Input label="Đã làm được rồi? Ghi một kỷ niệm" value={memory} maxLength={160} autoComplete="off" placeholder="Ví dụ: Lạnh run nhưng đáng" onChange={(event) => setMemory(event.target.value)} />
      <PhotoField value={photo} onChange={setPhoto} />
      <Button variant="secondary" fullWidth onClick={markDone}><CheckCircle2 size={16} aria-hidden="true" />Đã làm</Button>
    </div>}

    <div className={styles.row}>
      {item.doneAt && <Button variant="secondary" onClick={() => { act({ type: "put", list: "life", item: { ...item, doneAt: undefined } }, { message: "Đã mở lại.", undo: true }); closeSheet(); }}>
        <Undo2 size={16} aria-hidden="true" />Mở lại
      </Button>}
      <Button variant="ghost" className={styles.danger} onClick={() => { act({ type: "remove", list: "life", id: item.id }, { message: `Đã xóa “${item.title}”.`, undo: true }); closeSheet(); }}>
        <Trash2 size={16} aria-hidden="true" />Xóa
      </Button>
    </div>
  </form>;
}
