"use client";

import { useState, type FormEvent, type RefObject } from "react";
import { Button, Checkbox, Dialog, DialogClose, Input } from "@/components/ui";
import { useDailyActivity } from "./DailyActivity";
import { validateResult } from "./resultValidation";
import styles from "./ResultEntry.module.css";

/** Result drawer (bottom sheet on phones), opened from any tab via setRecordGoal(goalId). */
export function ResultSheet({ finalFocusRef }: { finalFocusRef: RefObject<HTMLElement | null> }) {
  const { recordGoal, setRecordGoal } = useDailyActivity();
  // Keep the last goal while the close animation runs; bump `n` so every opening starts from fresh values.
  const [prev, setPrev] = useState(recordGoal);
  const [session, setSession] = useState({ goalId: recordGoal ?? "g-run", n: 0 });
  if (recordGoal !== prev) {
    setPrev(recordGoal);
    if (recordGoal) setSession({ goalId: recordGoal, n: session.n + 1 });
  }
  const running = session.goalId === "g-run";
  const close = (open: boolean) => {
    if (open) return;
    // A just-ticked task row has moved to the completed list, so fall back to its summary.
    if (!finalFocusRef.current?.isConnected) finalFocusRef.current = document.querySelector<HTMLElement>("[data-completed-summary]");
    setRecordGoal(null);
  };
  return (
    <Dialog
      open={recordGoal !== null}
      onOpenChange={close}
      finalFocusRef={finalFocusRef}
      title={running ? "Buổi chạy của bạn" : "Cuốn sách đang đọc"}
      description="Ghi kết quả thực tế. Bạn cũng có thể để sau."
      footer={<><DialogClose asChild><Button variant="ghost">Để sau</Button></DialogClose><Button type="submit" form="result-form">Ghi nhận</Button></>}
    >
      <ResultForm key={session.n} goalId={session.goalId} onDone={() => close(false)} />
    </Dialog>
  );
}

function ResultForm({ goalId, onDone }: { goalId: string; onDone: () => void }) {
  const { results, saveResult } = useDailyActivity();
  const running = goalId === "g-run";
  const [value, setValue] = useState(String(running ? results.distance : results.pages));
  const [pace, setPace] = useState(results.pace);
  const [finished, setFinished] = useState(results.finishedBook);
  const [error, setError] = useState<string | null>(null);
  const paceError = error?.includes("pace") ? error : null;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = validateResult(goalId, value, pace);
    setError(problem);
    if (problem) return;
    saveResult(running ? { ...results, distance: Number(value), pace: pace.trim(), bestDistance: Math.max(results.bestDistance, Number(value)) }
      : { ...results, pages: Number(value), finishedBook: Number(value) === 240 && finished });
    onDone();
  };
  return <form id="result-form" className={styles.entry} onSubmit={submit} noValidate aria-label={running ? "Ghi kết quả chạy" : "Ghi kết quả đọc"}>
    <div className={styles.fields}>
      <Input data-autofocus label={running ? "Quãng đường (km)" : "Trang hiện tại / 240"} inputMode="decimal" value={value} onChange={(event) => { setValue(event.target.value); setError(null); }} error={paceError ? null : error} />
      {running && <Input label="Pace (phút:giây/km)" placeholder="6:30" value={pace} onChange={(event) => { setPace(event.target.value); setError(null); }} error={paceError} />}
    </div>
    {!running && Number(value) === 240 && <Checkbox label="Tôi đã đọc xong cuốn này" checked={finished} onChange={() => setFinished(!finished)} />}
  </form>;
}
