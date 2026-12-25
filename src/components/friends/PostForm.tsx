"use client";

import { Send } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui";
import { doneOn } from "@/store/model";
import { sendPost } from "@/store/posts";
import { useNet, useStore } from "@/store/StoreProvider";
import styles from "./News.module.css";

/** The photo just taken, what it is of, and one line that may stay empty. */
export function PostForm({ title, photo }: { title?: string; photo: Blob }) {
  const { state, today, closeSheet, notify, fail } = useStore();
  const { sync } = useNet();
  const done = title ? [title] : doneOn(state, today);
  const [of, setOf] = useState(done[0]);
  const [words, setWords] = useState("");
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const made = URL.createObjectURL(photo);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- an address that has to be given back
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [photo]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const problem = await sendPost(sync.code!, of, words.trim(), photo);
    setBusy(false);
    if (problem) return fail(problem);
    closeSheet();
    notify("Đã khoe với bạn bè.");
  };
  return <form className={styles.form} onSubmit={(event) => void submit(event)}>
    {/* eslint-disable-next-line @next/next/no-img-element -- a local blob */}
    <span className={styles.preview}>{url && <img src={url} alt="Ảnh sắp đăng" />}</span>
    {done.length > 1 && <div className={styles.chips} role="group" aria-label="Ảnh này là của">{done.map((entry) => <button key={entry} type="button" aria-pressed={entry === of} onClick={() => setOf(entry)}>{entry}</button>)}</div>}
    <input className={styles.words} aria-label="Viết một dòng" placeholder="Viết một dòng, không bắt buộc" value={words} maxLength={140} autoComplete="off" enterKeyHint="send" onChange={(event) => setWords(event.target.value)} />
    <Button type="submit" fullWidth loading={busy}><Send size={17} aria-hidden="true" />Khoe với bạn bè</Button>
    <p className={styles.note}>Chỉ người follow qua lại với bạn thấy. Ảnh tự ẩn sau 30 ngày.</p>
  </form>;
}
