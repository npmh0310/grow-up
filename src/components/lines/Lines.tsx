"use client";

import { Camera, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { PhotoField } from "@/components/sheets/PhotoField";
import sheets from "@/components/sheets/Sheets.module.css";
import { Button, Section, Textarea } from "@/components/ui";
import { Photo } from "@/components/ui/Photo";
import rows from "@/components/ui/Rows.module.css";
import { formatDay, linesOnThisDay, type Day, type Line } from "@/store/model";
import { useStore } from "@/store/StoreProvider";
import styles from "./Lines.module.css";

const longDay = (day: Day) => formatDay(day, { day: "numeric", month: "numeric", year: "numeric" });

/** The line of one day: a place to write it, then the line itself with the one from a year ago. */
export function DayLine({ day }: { day: Day }) {
  const { state, today, openSheet } = useStore();
  const line = state.lines.find((entry) => entry.id === day);
  const [before] = linesOnThisDay(state, day);
  const years = before && Number(day.slice(0, 4)) - Number(before.id.slice(0, 4));
  return <Section id="day-line" title={day === today ? "Một dòng hôm nay" : "Một dòng"}
    more={state.lines.length > 0 && <button type="button" className={rows.more} onClick={() => openSheet({ kind: "lines" })}>Xem lại</button>}>
    {line
      ? <LineRow line={line} />
      : <button type="button" className={styles.write} onClick={() => openSheet({ kind: "line", day })}>
          {day === today ? "Hôm nay có gì đáng nhớ?" : "Ngày này có gì đáng nhớ?"}<span aria-hidden="true"><Camera size={19} strokeWidth={1.8} /></span>
        </button>}
    {before && <button type="button" className={styles.before} onClick={() => openSheet({ kind: "line", day: before.id })}>
      <b>{years === 1 ? "Ngày này năm trước" : `Ngày này ${years} năm trước`}</b><span>{before.text}</span>
    </button>}
  </Section>;
}

function LineRow({ line, dated }: { line: Line; dated?: boolean }) {
  const { openSheet } = useStore();
  return <button type="button" className={styles.line} onClick={() => openSheet({ kind: "line", day: line.id })}>
    <span className={styles.text}>{dated && <span className={rows.muted}>{longDay(line.id)}</span>}<span>{line.text}</span></span>
    {line.photo && <Photo id={line.photo} alt="" className={styles.thumb} />}
  </button>;
}

export function LineForm({ day }: { day: Day }) {
  const { state, act, closeSheet, fail } = useStore();
  const line = state.lines.find((entry) => entry.id === day);
  const [text, setText] = useState(line?.text ?? "");
  const [photo, setPhoto] = useState(line?.photo);
  const [error, setError] = useState<string | null>(null);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) { setError("Viết một câu trước nhé."); return fail("Viết một câu trước nhé."); }
    act({ type: "put", list: "lines", item: { id: day, text: text.trim(), photo } }, { message: "Đã giữ lại." });
    closeSheet();
  };
  return <form noValidate className={sheets.form} onSubmit={submit}>
    <Textarea label="Điều đáng nhớ" rows={3} maxLength={280} value={text} error={error} data-autofocus={line ? undefined : ""} onChange={(event) => { setText(event.target.value); setError(null); }} />
    <PhotoField value={photo} onChange={setPhoto} />
    <Button type="submit" fullWidth>Lưu</Button>
    {line && <Button variant="ghost" className={sheets.danger} onClick={() => { act({ type: "remove", list: "lines", id: day }, { message: "Đã xóa dòng này.", undo: true }); closeSheet(); }}>
      <Trash2 size={16} aria-hidden="true" />Xóa
    </Button>}
  </form>;
}

const PAGE = 60;
/** Newest first. */
export function LineList() {
  const { state } = useStore();
  const [shown, setShown] = useState(PAGE);
  const lines = [...state.lines].sort((a, b) => b.id.localeCompare(a.id));
  return <>
    <ul role="list">{lines.slice(0, shown).map((line) => <li key={line.id}><LineRow line={line} dated /></li>)}</ul>
    {lines.length > shown && <Button variant="ghost" fullWidth onClick={() => setShown(shown + PAGE)}>Xem thêm</Button>}
  </>;
}
