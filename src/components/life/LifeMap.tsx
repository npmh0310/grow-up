"use client";

import { ChevronLeft, ChevronRight, Mail } from "lucide-react";
import { useState, type FormEvent, type MouseEvent } from "react";
import { Button, IconButton, Input, Select } from "@/components/ui";
import { Photo } from "@/components/ui/Photo";
import rows from "@/components/ui/Rows.module.css";
import { birthdayAt, formatDay, formatNumber, LIFE_YEARS, lifeWeek, weeksLived, type AppState, type Day } from "@/store/model";
import { useStore } from "@/store/StoreProvider";
import { letterTitle, useOpenLetter } from "./Letters";
import styles from "./Life.module.css";

type Tone = "ahead" | "lived" | "line" | "done" | "now";
/** Tone of any week. A thing from the 100 outshines a written line. */
function toneOf(state: AppState, birth: Day, today: Day) {
  const key = (day: Day) => { const { age, week } = lifeWeek(birth, day); return age * 52 + week; };
  const now = key(today);
  const done = new Set(state.life.flatMap((item) => item.doneAt ? key(item.doneAt) : []));
  const lines = new Set(state.lines.map((line) => key(line.id)));
  return (age: number, week: number): Tone => {
    const at = age * 52 + week;
    return done.has(at) ? "done" : at === now ? "now" : at > now ? "ahead" : lines.has(at) ? "line" : "lived";
  };
}

const LEFT = 20, STEP = 6.5, SIZE = 5;

/** A whole life on one screen: a row per year, a square per week. Tapping opens that year. */
export function LifeMap() {
  const { state, today, openSheet } = useStore();
  const [editing, setEditing] = useState(false);
  const { birth, lifeYears = LIFE_YEARS } = state;
  if (!birth || editing) return <BirthForm onDone={() => setEditing(false)} />;
  const { age } = lifeWeek(birth, today);
  const years = Math.max(lifeYears, age + 1);
  const tone = toneOf(state, birth, today);
  const paths: Record<Tone, string> = { ahead: "", lived: "", line: "", done: "", now: "" };
  for (let y = 0; y < years; y++) for (let w = 0; w < 52; w++) paths[tone(y, w)] += `M${LEFT + w * STEP} ${y * STEP}h${SIZE}v${SIZE}h-${SIZE}z`;
  const open = (event: MouseEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    // `detail` is 0 when it was pressed with the keyboard.
    openSheet({ kind: "age", age: event.detail ? Math.min(years - 1, Math.max(0, Math.floor((event.clientY - box.top) / box.height * years))) : age });
  };
  return <section aria-labelledby="life-map">
    <div className={rows.sectionHead}>
      <h2 id="life-map" className={rows.heading}>Tuần thứ {formatNumber(weeksLived(birth, today))}</h2>
      <span className={rows.count}>{age} tuổi</span>
      <button type="button" className={rows.more} onClick={() => setEditing(true)}>Sửa</button>
    </div>
    <button type="button" className={styles.map} aria-label={`Bản đồ ${years} năm, mỗi ô một tuần. Mở từng năm.`} onClick={open}>
      <svg viewBox={`0 0 ${LEFT + 52 * STEP - 1.5} ${years * STEP}`} aria-hidden="true">
        {Array.from({ length: Math.ceil(years / 10) }, (_, i) => <text key={i} x={0} y={i * 10 * STEP + 6}>{i * 10}</text>)}
        {(Object.keys(paths) as Tone[]).map((key) => <path key={key} data-tone={key} d={paths[key]} />)}
        {state.letters.map((letter) => {
          const { age: y, week } = lifeWeek(birth, letter.opensOn);
          return y >= 0 && y < years && <path key={letter.id} className={styles.envelope} d={`M${Math.min(LEFT + week * STEP - 3.5, LEFT + 52 * STEP - 13.5)} ${y * STEP - 1.5}h12v8h-12zl6 4.5l6-4.5`} />;
        })}
      </svg>
    </button>
    <p className={styles.legend}><span><i data-tone="lived" />Đã sống</span><span><i data-tone="line" />Có viết một dòng</span><span><i data-tone="done" />Điều đã làm</span>{state.letters.length > 0 && <span><Mail size={12} aria-hidden="true" />Thư hẹn mở</span>}</p>
  </section>;
}

function BirthForm({ onDone }: { onDone: () => void }) {
  const { state, today, act, fail } = useStore();
  const [birth, setBirth] = useState(state.birth ?? "");
  const [years, setYears] = useState(state.lifeYears ?? LIFE_YEARS);
  const [error, setError] = useState<string | null>(null);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (birth < "1900-01-01" || birth > today) { setError("Chọn ngày sinh của bạn nhé."); return fail("Chọn ngày sinh của bạn nhé."); }
    act({ type: "setBirth", birth, lifeYears: years });
    onDone();
  };
  return <form noValidate className={styles.birth} onSubmit={submit}>
    <p className={styles.muted}>Cả đời trên một màn hình, mỗi ô là một tuần. Điều đã làm sẽ sáng lên đúng tuần đó.</p>
    <Input label="Ngày sinh" type="date" value={birth} max={today} error={error} onChange={(event) => { setBirth(event.target.value); setError(null); }} />
    <Select label="Vẽ bao nhiêu năm" value={years} onChange={(event) => setYears(Number(event.target.value))}>
      {[60, 70, 80, 90, 100].map((entry) => <option key={entry} value={entry}>{entry} năm</option>)}
    </Select>
    <Button type="submit" fullWidth>Xem bản đồ</Button>
  </form>;
}

/** One year of age: its weeks as a band, then what was done and written in it. */
export function LifeYear({ age }: { age: number }) {
  const { state, today, openSheet } = useStore();
  const openLetter = useOpenLetter();
  const birth = state.birth;
  if (!birth) return null;
  const from = birthdayAt(birth, age), to = birthdayAt(birth, age + 1);
  const last = Math.max(state.lifeYears ?? LIFE_YEARS, lifeWeek(birth, today).age + 1) - 1;
  const tone = toneOf(state, birth, today);
  const inYear = (day?: Day): day is Day => !!day && day >= from && day < to;
  const entries = [
    ...state.life.filter((item) => inYear(item.doneAt)).map((item) => ({ day: item.doneAt!, text: item.title, photo: item.photo, done: true, open: () => openSheet({ kind: "life", id: item.id }) })),
    ...state.lines.filter((line) => inYear(line.id)).map((line) => ({ day: line.id, text: line.text, photo: line.photo, done: false, open: () => openSheet({ kind: "line", day: line.id }) })),
    ...state.letters.filter((letter) => inYear(letter.opensOn)).map((letter) => ({ day: letter.opensOn, text: letter.opensOn > today ? "Thư hẹn mở" : letterTitle(letter), photo: undefined, done: false, open: () => openLetter(letter) })),
  ].sort((a, b) => b.day.localeCompare(a.day));
  const full = (day: Day) => formatDay(day, { day: "numeric", month: "numeric", year: "numeric" });
  return <div className={styles.year}>
    <div className={styles.yearHead}>
      <IconButton label="Năm trước" icon={<ChevronLeft />} disabled={age <= 0} onClick={() => openSheet({ kind: "age", age: age - 1 })} />
      <span className={styles.muted}>{full(from)} đến {full(to)}</span>
      <IconButton label="Năm sau" icon={<ChevronRight />} disabled={age >= last} onClick={() => openSheet({ kind: "age", age: age + 1 })} />
    </div>
    <div className={styles.band} aria-hidden="true">{Array.from({ length: 52 }, (_, week) => <i key={week} data-tone={tone(age, week)} />)}</div>
    {entries.length
      ? <ul role="list" className={styles.list}>{entries.map((entry, i) => <li key={`${entry.done}${entry.day}${i}`}>
          <button type="button" className={styles.item} onClick={entry.open}>
            <i className={styles.dot} data-tone={entry.done ? "done" : "line"} aria-hidden="true" />
            <span className={styles.text}><span className={styles.title}>{entry.done && <span className="visually-hidden">Đã làm: </span>}{entry.text}</span><span className={styles.meta}>{formatDay(entry.day)}</span></span>
            {entry.photo && <Photo id={entry.photo} alt="" className={styles.thumb} />}
          </button>
        </li>)}</ul>
      : <p className={styles.muted}>{from > today ? "Những tuần này còn ở phía trước." : "Chưa ghi gì trong năm này. Điều nào đã làm, bạn đặt lại ngày trong 100 điều là nó hiện ở đây."}</p>}
  </div>;
}
