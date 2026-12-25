"use client";

import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { useNet, useStore } from "@/store/StoreProvider";
import styles from "./Sheets.module.css";

/** Offers a few first tasks for a new goal; only the ticked ones are added. Hidden until the server has a key and this device is synced. */
export function SuggestTasks({ title, why, picked, onPick }: { title: string; why: string; picked: string[]; onPick: (tasks: string[]) => void }) {
  const { fail } = useStore();
  const { sync } = useNet();
  const { code } = sync;
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tasks, setTasks] = useState<string[]>([]);
  const headers = { authorization: `Bearer ${code}`, "content-type": "application/json" };

  useEffect(() => {
    if (!code) return;
    let gone = false;
    void fetch("/api/suggest", { cache: "no-store", headers: { authorization: `Bearer ${code}` } }).then((response) => response.json())
      .then((body) => { if (!gone) setOn(body.on === true); }).catch(() => { /* offline: the form works without it */ });
    return () => { gone = true; };
  }, [code]);
  if (!on) return null;

  const ask = async () => {
    if (!title.trim()) return fail("Nhập tên mục tiêu trước nhé.");
    setBusy(true);
    try {
      const response = await fetch("/api/suggest", { method: "POST", headers, body: JSON.stringify({ title, why }) });
      const body = await response.json();
      if (!response.ok) return fail(body.error);
      setTasks(body.tasks);
      onPick([]);
    } catch { fail("Chưa gợi ý được, kiểm tra mạng rồi thử lại nhé."); }
    finally { setBusy(false); }
  };

  return <fieldset className={styles.group}>
    {tasks.length > 0 && <>
      <legend>Chọn việc muốn thêm</legend>
      <ul role="list" className={styles.suggest}>{tasks.map((task) => <li key={task}><label>
        <input type="checkbox" checked={picked.includes(task)} onChange={(event) => onPick(event.target.checked ? [...picked, task] : picked.filter((entry) => entry !== task))} />{task}
      </label></li>)}</ul>
    </>}
    <Button variant="secondary" fullWidth loading={busy} onClick={() => void ask()}><Sparkles size={16} aria-hidden="true" />{tasks.length ? "Gợi ý lại" : "Gợi ý vài việc đầu tiên"}</Button>
    <p className={styles.muted}>AI chỉ nhận tên và lý do của mục tiêu này.</p>
  </fieldset>;
}
