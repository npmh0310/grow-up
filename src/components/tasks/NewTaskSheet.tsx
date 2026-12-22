"use client";

import { Plus } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useDailyActivity } from "@/components/activity/DailyActivity";
import { Button, Dialog, Input, Select } from "@/components/ui";
import { MAX_FOCUS } from "@/fixtures/today";
import { summarize, validateTitle, type Destination } from "./todayState";
import styles from "./NewTaskSheet.module.css";

/** Shared "Thêm việc" drawer (bottom sheet on phones), opened from any tab via openAddTask(). */
export function NewTaskSheet() {
  const { tasks, habits, dispatch, addTaskOpen, setAddTaskOpen } = useDailyActivity();
  const [title, setTitle] = useState("");
  const [destination, setDestination] = useState<Destination>("today");
  const [error, setError] = useState<string | null>(null);
  const [destError, setDestError] = useState<string | null>(null);
  const [added, setAdded] = useState("");
  const nextId = useRef(1);

  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(""), 4000);
    return () => clearTimeout(timer);
  }, [added]);

  const change = (open: boolean) => {
    setAddTaskOpen(open);
    if (!open) { setError(null); setDestError(null); }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = validateTitle(title);
    setError(problem);
    if (problem) return;
    if (destination === "focus" && summarize(tasks, habits).focusCount >= MAX_FOCUS) {
      return setDestError(`Đã đủ ${MAX_FOCUS} việc trọng tâm. Chọn "Việc hôm nay" hoặc bỏ một việc trọng tâm.`);
    }
    setDestError(null);
    dispatch({ type: "add", id: `new-${nextId.current++}`, title: title.trim(), destination });
    setAdded(`Đã thêm "${title.trim()}" vào ${destination === "focus" ? "việc trọng tâm" : "việc hôm nay"}.`);
    setTitle("");
    setDestination("today");
    setAddTaskOpen(false);
  };

  return (
    <>
      <Dialog open={addTaskOpen} onOpenChange={change} title="Thêm việc" description="Chỉ lưu trong phiên xem thử.">
        <form id="new-task-form" onSubmit={submit} noValidate className={styles.form}>
          <Input label="Công việc mới" value={title} error={error} onChange={(e) => setTitle(e.target.value)}
            placeholder="Ví dụ: Đọc 10 trang sách" autoComplete="off" autoFocus />
          <Select label="Thêm vào" value={destination} error={destError}
            onChange={(e) => { setDestination(e.target.value as Destination); setDestError(null); }}>
            <option value="today">Việc hôm nay</option>
            <option value="focus">Việc trọng tâm</option>
          </Select>
          <Button type="submit"><Plus aria-hidden="true" size={18} />Thêm công việc</Button>
        </form>
      </Dialog>
      <p role="status" className={styles.toast}>{addTaskOpen ? "" : added}</p>
    </>
  );
}
