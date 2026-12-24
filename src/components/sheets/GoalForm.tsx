"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Input, Select, Textarea } from "@/components/ui";
import { newId, priorityGoal, SHOW_LINKS, type Goal } from "@/store/model";
import { useStore } from "@/store/StoreProvider";
import { parseAmount, titleError } from "@/store/validate";
import goalStyles from "@/components/goals/Goals.module.css";
import rows from "@/components/ui/Rows.module.css";
import { SuggestTasks } from "./SuggestTasks";
import styles from "./Sheets.module.css";

/** Add form without `goal` (opens the new goal's page), edit form with it. `lifeId` links it to a life item and borrows its name. */
export function GoalForm({ goal, lifeId }: { goal?: Goal; lifeId?: string }) {
  const { state, today, act, closeSheet, fail } = useStore();
  const router = useRouter();
  const life = state.life.find((item) => item.id === (goal?.lifeId ?? lifeId));
  const thisYear = Number(today.slice(0, 4));
  const years = [...new Set([thisYear, thisYear + 1, goal?.year ?? thisYear])].sort();
  const [title, setTitle] = useState(goal?.title ?? life?.title ?? "");
  const [why, setWhy] = useState(goal?.why ?? "");
  const [year, setYear] = useState(goal?.year ?? thisYear);
  const [byNumber, setByNumber] = useState(!!goal?.metric);
  const [start, setStart] = useState(String(goal?.metric?.start ?? 0).replace(".", ","));
  const [target, setTarget] = useState(goal?.metric ? String(goal.metric.target).replace(".", ",") : "");
  const [unit, setUnit] = useState(goal?.metric?.unit ?? "");
  const [take, setTake] = useState<"" | "sum" | "max">(goal?.metric?.health?.take ?? "");
  const [firstTasks, setFirstTasks] = useState<string[]>([]);
  const [errors, setErrors] = useState<Partial<Record<"title" | "start" | "target" | "unit", string>>>({});

  const inKm = unit.trim().toLowerCase() === "km";
  const from = parseAmount(start);
  const to = parseAmount(target);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problems = {
      title: titleError(title) ?? undefined,
      ...(byNumber && {
        start: from === null ? "Số bắt đầu cần là số từ 0 trở lên." : undefined,
        target: to === null ? "Đích cần là số từ 0 trở lên." : to === from ? "Đích phải khác số bắt đầu." : undefined,
        unit: !unit.trim() ? "Nhập đơn vị, ví dụ km." : undefined,
      }),
    };
    setErrors(problems);
    const problem = Object.values(problems).find(Boolean);
    if (problem) return fail(problem);
    const item: Goal = {
      ...(goal ?? { id: newId(), status: "active" as const, lifeId }),
      title: title.trim(), why: why.trim() || undefined, year,
      metric: byNumber ? { start: from!, target: to!, unit: unit.trim(), health: inKm && take ? { take, from: goal?.metric?.health?.from ?? today } : undefined } : undefined,
    };
    for (const name of firstTasks) act({ type: "put", list: "tasks", item: { id: newId(), title: name, focus: false } });
    act({ type: "put", list: "goals", item }, { message: goal ? "Đã lưu mục tiêu." : `Đã tạo mục tiêu “${item.title}”${firstTasks.length ? ` và ${firstTasks.length} việc` : ""}.` });
    closeSheet();
    if (goal) return;
    // The first goal becomes the priority one, so Home shows it on top.
    if (!priorityGoal(state)) act({ type: "setPriority", goalId: item.id }, { message: `Đã tạo “${item.title}”. Trang chủ sẽ nhắc bạn mục tiêu này.` });
    router.push(`/preview/year/${item.id}`);
  };

  return <form onSubmit={submit} noValidate className={styles.form}>
    {SHOW_LINKS && life && <p className={styles.muted}>Từ 100 điều: {life.title}</p>}
    <Input label="Tên mục tiêu" value={title} error={errors.title} maxLength={120} autoComplete="off" placeholder="Ví dụ: Chạy 10km không nghỉ"
      onChange={(event) => { setTitle(event.target.value); setErrors({}); }} data-autofocus={goal ? undefined : ""} />
    <Textarea label="Vì sao điều này quan trọng?" rows={2} maxLength={300} value={why} onChange={(event) => setWhy(event.target.value)} />
    <Select label="Năm" value={year} onChange={(event) => setYear(Number(event.target.value))}>
      {years.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
    </Select>
    <fieldset className={styles.group}>
      <legend>Đo tiến độ</legend>
      <div className={rows.segments}>
        {([[false, SHOW_LINKS ? "Theo việc đã xong" : "Chỉ cần làm xong"], [true, "Theo con số"]] as const).map(([value, label]) =>
          <button key={label} type="button" className={rows.segment} aria-pressed={byNumber === value} onClick={() => { setByNumber(value); setErrors({}); }}>{label}</button>)}
      </div>
      {byNumber
        ? <>
            <div className={goalStyles.fields}>
              <Input label="Bắt đầu" value={start} error={errors.start} inputMode="decimal" autoComplete="off" onChange={(event) => { setStart(event.target.value); setErrors({}); }} />
              <Input label="Đích" value={target} error={errors.target} inputMode="decimal" autoComplete="off" placeholder="10" onChange={(event) => { setTarget(event.target.value); setErrors({}); }} />
              <Input label="Đơn vị" value={unit} error={errors.unit} maxLength={12} autoComplete="off" placeholder="km" onChange={(event) => { setUnit(event.target.value); setErrors({}); }} />
            </div>
            {inKm && <>
              <Select label="Tự lấy km từ iPhone" value={take} onChange={(event) => setTake(event.target.value as typeof take)}>
                <option value="">Không, tôi tự ghi</option>
                <option value="sum">Cộng dồn mỗi ngày</option>
                <option value="max">Lấy ngày dài nhất</option>
              </Select>
              {take && <p className={styles.muted}>iPhone gộp cả đi bộ lẫn chạy. Cần nối một lần trong Cá nhân → Số bước từ iPhone.</p>}
            </>}
            {from !== null && to !== null && to < from && <p className={styles.muted}>Giảm dần: tiến độ tăng khi số đo đi xuống.</p>}
          </>
        : <p className={styles.muted}>{SHOW_LINKS ? "Tiến độ là phần việc đã xong của mục tiêu." : "Khi nào làm được thì đánh dấu xong."}</p>}
    </fieldset>
    {!goal && <SuggestTasks title={title} why={why} picked={firstTasks} onPick={setFirstTasks} />}
    <Button type="submit" fullWidth>{goal ? "Lưu" : "Tạo mục tiêu"}</Button>
  </form>;
}
