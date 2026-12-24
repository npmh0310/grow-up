"use client";

import { ChevronRight, Lock, Mail, MailOpen, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { PhotoField } from "@/components/sheets/PhotoField";
import sheets from "@/components/sheets/Sheets.module.css";
import { Button, Input, Section, Textarea } from "@/components/ui";
import { Photo } from "@/components/ui/Photo";
import rows from "@/components/ui/Rows.module.css";
import { birthdayAt, daysBetween, formatDay, formatNumber, newId, shiftDay, type Day, type Letter } from "@/store/model";
import { useStore } from "@/store/StoreProvider";
import home from "@/components/home/Home.module.css";
import styles from "./Life.module.css";

const full = (day: Day) => formatDay(day, { day: "numeric", month: "numeric", year: "numeric" });
export const letterTitle = (letter: Letter) => `Thư từ ${full(letter.writtenOn)}`;

/** Opening it on or after its day marks it read, so Home stops offering it. */
export function useOpenLetter() {
  const { today, act, openSheet } = useStore();
  return (letter: Letter) => {
    if (letter.opensOn <= today && !letter.openedAt) act({ type: "put", list: "letters", item: { ...letter, openedAt: today } });
    openSheet({ kind: "letter", id: letter.id });
  };
}

/** On Home, only from the day a letter may be opened until it is. */
export function LetterDue() {
  const { state, today } = useStore();
  const open = useOpenLetter();
  const due = state.letters.filter((letter) => letter.opensOn <= today && !letter.openedAt).sort((a, b) => a.opensOn.localeCompare(b.opensOn))[0];
  return due && <button type="button" className={home.review} onClick={() => open(due)}>
    <Mail size={17} aria-hidden="true" />Bạn của ngày {full(due.writtenOn)} gửi thư<ChevronRight size={16} aria-hidden="true" />
  </button>;
}

export function Letters() {
  const { state, today, openSheet } = useStore();
  const open = useOpenLetter();
  const letters = [...state.letters].sort((a, b) => a.opensOn.localeCompare(b.opensOn));
  return <div className={styles.letters}><Section id="letters" title="Thư gửi tương lai" more={<button type="button" className={rows.more} onClick={() => openSheet({ kind: "letter" })}><Plus size={16} aria-hidden="true" />Viết thư</button>}>
    {letters.length === 0 && <p className={styles.muted}>Viết cho mình của nhiều năm sau. Thư khóa lại tới đúng ngày mới mở được.</p>}
    <ul role="list">{letters.map((letter) => {
      const ready = letter.opensOn <= today;
      const Icon = letter.openedAt ? MailOpen : ready ? Mail : Lock;
      return <li key={letter.id}><button type="button" className={styles.item} onClick={() => open(letter)}>
        <span className={rows.tile} data-tone={ready ? 0 : 1}><Icon size={17} strokeWidth={1.8} aria-hidden="true" /></span>
        <span className={styles.text}>
          <span className={styles.title}>{ready ? letterTitle(letter) : `Mở ngày ${full(letter.opensOn)}`}</span>
          <span className={styles.meta}>{letter.openedAt ? "Đã mở" : ready ? "Mở được rồi" : `Còn ${formatNumber(daysBetween(today, letter.opensOn))} ngày`}</span>
        </span>
      </button></li>;
    })}</ul>
  </Section></div>;
}

const AFTER = [1, 5, 10];
export function LetterForm() {
  const { today, act, closeSheet, fail } = useStore();
  const [text, setText] = useState("");
  const [after, setAfter] = useState<number | null>(1);
  const [day, setDay] = useState("");
  const [photo, setPhoto] = useState<string>();
  const [wrong, setWrong] = useState<"text" | "day" | null>(null);
  const opensOn = after ? birthdayAt(today, after) : day;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) { setWrong("text"); return fail("Viết vài dòng trước nhé."); }
    if (opensOn <= today) { setWrong("day"); return fail("Chọn một ngày sau hôm nay nhé."); }
    act({ type: "put", list: "letters", item: { id: newId(), text: text.trim(), photo, writtenOn: today, opensOn } }, { message: `Đã khóa thư tới ${full(opensOn)}.`, undo: true });
    closeSheet();
  };
  return <form noValidate className={sheets.form} onSubmit={submit}>
    <Textarea label="Gửi mình của sau này" rows={6} maxLength={3000} value={text} error={wrong === "text" ? "Viết vài dòng trước nhé." : null} onChange={(event) => { setText(event.target.value); setWrong(null); }} />
    <div className={rows.segments} role="group" aria-label="Mở sau">
      {[...AFTER, null].map((years) => <button key={years} type="button" className={rows.segment} aria-pressed={after === years} onClick={() => { setAfter(years); setWrong(null); }}>{years ? `${years} năm` : "Chọn ngày"}</button>)}
    </div>
    {after === null && <Input label="Ngày mở" type="date" min={shiftDay(today, 1)} value={day} error={wrong === "day" ? "Chọn một ngày sau hôm nay nhé." : null} onChange={(event) => { setDay(event.target.value); setWrong(null); }} />}
    <PhotoField value={photo} onChange={setPhoto} />
    <Button type="submit" fullWidth><Lock size={16} aria-hidden="true" />{after ? `Khóa tới ${full(opensOn)}` : "Khóa thư lại"}</Button>
  </form>;
}

export function LetterView({ letter }: { letter: Letter }) {
  const { today, act, closeSheet } = useStore();
  const locked = letter.opensOn > today;
  return <div className={sheets.form}>
    {locked
      ? <p className={styles.muted}>Bạn viết thư này ngày {full(letter.writtenOn)}. Còn {formatNumber(daysBetween(today, letter.opensOn))} ngày nữa mới mở được.</p>
      : <>
        <p className={styles.letter}>{letter.text}</p>
        {letter.photo && <Photo id={letter.photo} alt="Ảnh kèm thư" className={styles.letterPhoto} />}
      </>}
    <Button variant="ghost" className={sheets.danger} onClick={() => { act({ type: "remove", list: "letters", id: letter.id }, { message: "Đã xóa thư.", undo: true }); closeSheet(); }}>
      <Trash2 size={16} aria-hidden="true" />Xóa thư
    </Button>
  </div>;
}
