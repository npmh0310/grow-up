"use client";

import { Camera, CircleCheck, Send } from "lucide-react";
import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import { Face } from "@/components/friends/Face";
import { Picture } from "@/components/friends/Picture";
import { usePhotoPicker } from "@/components/friends/usePhotoPicker";
import { Report } from "@/components/friends/Report";
import { IconButton, Runner } from "@/components/ui";
import rows from "@/components/ui/Rows.module.css";
import { vietnamDate } from "@/lib/dates";
import { toBase64 } from "@/lib/photo";
import { sendReport } from "@/store/friends";
import { photoPath, type Crew, type Note } from "@/store/crews";
import { newId, relativeDay } from "@/store/model";
import { useNet, useStore } from "@/store/StoreProvider";
import styles from "./Crews.module.css";
import { noteLine } from "./look";

const clock = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit" });
const HOUR = 3_600_000;

/** Fills the screen under the header: messages scroll, the line to write on stays. */
export function CrewChat({ crew }: { crew: Crew }) {
  const { today, fail } = useStore();
  const { crews: { notes, send } } = useNet();
  const [words, setWords] = useState("");
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  // The same until it arrived, so sending again after a lost answer makes no second message.
  const id = useRef(newId());
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    box.current!.style.setProperty("--top", `${box.current!.getBoundingClientRect().top + window.scrollY}px`);
  }, []);
  const unread = crew.unread > 0;
  useEffect(() => { if (unread) void send({ crew: crew.id, seen: true }); }, [unread, crew.id, send]);

  const say = async (photo?: Blob) => {
    if (busy || (!photo && !words.trim())) return;
    setBusy(true);
    const problem = await send({ crew: crew.id, say: { id: id.current, words: words.trim(), photo: photo && await toBase64(photo) } });
    setBusy(false);
    if (problem) return fail(problem);
    id.current = newId();
    setWords("");
  };
  const { pick, input } = usePhotoPicker((photo) => void say(photo));
  const unsay = (note: Note) => void send({ crew: crew.id, unsay: note.id }).then((problem) => { if (problem) fail(problem); });

  return <div ref={box} className={styles.chat} data-chat>{input}
    {/* Drawn from the bottom up, so the newest is in sight without any scrolling by hand. */}
    <div className={styles.notes} tabIndex={0} role="log" aria-label="Tin nhắn">{!notes ? <Runner /> : <ul role="list">
      {notes.map((note, i) => {
        const before = notes[i - 1], at = new Date(note.at), day = vietnamDate(at);
        const late = !before || at.getTime() - Date.parse(before.at) > HOUR;
        const follows = !late && before.kind === "text" && before.mine === note.mine && before.name === note.name;
        return <Fragment key={note.id}>
          {late && <li className={styles.time}>{day === today ? "" : `${relativeDay(day, today)}, `}{clock.format(at)}</li>}
          {note.kind === "done" ? <li className={styles.did}><CircleCheck size={15} aria-hidden="true" />{noteLine(note)}</li>
            : <li className={styles.note} data-mine={note.mine || undefined} data-follows={follows || undefined}>
              {!note.mine && <><Face name={note.name} size={28} />{!follows && <small>{note.name}</small>}</>}
              {note.mine
                ? <><button type="button" className={styles.bubble} data-photo={note.photo || undefined} aria-expanded={picked === note.id} onClick={() => setPicked(picked === note.id ? null : note.id)}><Said note={note} /></button>
                  {picked === note.id && <button type="button" className={styles.unsay} onClick={() => unsay(note)}>Gỡ</button>}</>
                : <><button type="button" className={styles.bubble} data-photo={note.photo || undefined} aria-expanded={picked === note.id} onClick={() => setPicked(picked === note.id ? null : note.id)}><Said note={note} /></button>
                  {picked === note.id && <Report title="Báo xấu tin nhắn này" send={(code, reason) => sendReport(code, "note", note.id, reason).then((problem) => { if (!problem) void send({ crew: crew.id, seen: true }); return problem; })}
                    trigger={<button type="button" className={styles.unsay}>Báo xấu</button>} />}</>}
            </li>}
        </Fragment>;
      })}
      {!notes.length && <li className={`${rows.muted} ${styles.time}`}>Nhắn câu đầu tiên cho cả nhóm nhé.</li>}
    </ul>}</div>
    <form className={styles.write} onSubmit={(event: FormEvent) => { event.preventDefault(); void say(); }}>
      <IconButton variant="soft" label="Gửi ảnh" icon={<Camera size={20} />} disabled={busy} onClick={() => pick()} />
      <input aria-label="Nhắn cho nhóm" placeholder="Nhắn cho nhóm" value={words} maxLength={500} autoComplete="off" enterKeyHint="send" onChange={(event) => setWords(event.target.value)} />
      <IconButton type="submit" variant="highlight" label="Gửi" loading={busy} icon={busy ? null : <Send size={19} />} />
    </form>
  </div>;
}

function Said({ note }: { note: Note }) {
  return <>{note.photo && <Picture path={photoPath(note)} alt={`Ảnh của ${note.mine ? "bạn" : note.name}`} />}{note.words && <span>{note.words}</span>}</>;
}
