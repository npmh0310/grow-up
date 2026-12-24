"use client";

import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button, InlineAlert, Input } from "@/components/ui";
import { formatNumber, metricValue, newId, type Goal, type MetricLog } from "@/store/model";
import { useStore } from "@/store/StoreProvider";
import { parseAmount } from "@/store/validate";
import styles from "./Sheets.module.css";

/** Records a measurement in the sheet; with `log` it edits that entry in place (goal page) and `onDone` closes it. */
export function MetricForm({ goal, log, onDone }: { goal: Goal; log?: MetricLog; onDone?: () => void }) {
  const { state, today, act, closeSheet, fail } = useStore();
  const metric = goal.metric!;
  const [value, setValue] = useState(log ? String(log.value).replace(".", ",") : "");
  const [day, setDay] = useState(log?.day ?? today);
  const [note, setNote] = useState(log?.note ?? "");
  const [errors, setErrors] = useState<{ value?: string; day?: string }>({});
  const done = onDone ?? closeSheet;
  const amount = parseAmount(value);
  // Works both ways: a goal can aim down (weight, minutes per km).
  const reached = amount !== null && goal.status !== "done" && (metric.target > metric.start ? amount >= metric.target : amount <= metric.target);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problems = {
      value: amount === null ? "Số đo cần là số từ 0 trở lên, ví dụ 3,5." : undefined,
      day: !day ? "Chọn ngày đo." : day > today ? "Ngày đo chưa tới, chọn hôm nay hoặc trước đó." : undefined,
    };
    setErrors(problems);
    const problem = problems.value ?? problems.day;
    if (problem) return fail(problem);
    act({ type: "put", list: "metricLogs", item: { id: log?.id ?? newId(), goalId: goal.id, day, value: amount!, note: note.trim() || undefined } },
      { message: reached ? "Đã ghi. Chạm đích rồi, đánh dấu xong khi bạn thấy đủ nhé!" : log ? "Đã lưu số đo." : "Đã ghi số đo." });
    done();
  };

  return <form onSubmit={submit} noValidate className={styles.form}>
    {!log && <p className={styles.muted}>Hiện tại {formatNumber(metricValue(state, goal))} · Đích {formatNumber(metric.target)} {metric.unit}</p>}
    <Input label={`Giá trị (${metric.unit})`} value={value} error={errors.value} inputMode="decimal" autoComplete="off" placeholder={formatNumber(metric.target)}
      onChange={(event) => { setValue(event.target.value); setErrors({}); }} data-autofocus="" />
    {reached && <InlineAlert tone="success">Chạm đích rồi! Khi thấy đủ, chọn Đánh dấu xong trong menu của mục tiêu.</InlineAlert>}
    <Input label="Ngày đo" type="date" value={day} max={today} error={errors.day} onChange={(event) => { setDay(event.target.value); setErrors({}); }} />
    <Input label="Ghi chú" value={note} maxLength={120} autoComplete="off" placeholder="Ví dụ: Pace 7:00/km" onChange={(event) => setNote(event.target.value)} />
    <Button type="submit" fullWidth>{log ? "Lưu" : "Ghi số đo"}</Button>
    {log && <div className={styles.row}>
      <Button variant="secondary" onClick={done}>Hủy</Button>
      <Button variant="ghost" className={styles.danger} onClick={() => { act({ type: "remove", list: "metricLogs", id: log.id }, { message: "Đã xóa số đo.", undo: true }); done(); }}>
        <Trash2 size={16} aria-hidden="true" />Xóa
      </Button>
    </div>}
  </form>;
}
