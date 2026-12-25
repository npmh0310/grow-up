"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Button, Input } from "@/components/ui";
import dialog from "@/components/layout/ProfileSheet.module.css";
import { myName } from "@/store/invite";
import { useStore } from "@/store/StoreProvider";

/** Asks what friends should see as this person's name. `send` returns an error message, or null when it worked. */
export function NameForm({ label, send, before, note, after }: { label: string; send: (name: string) => Promise<string | null>; before?: ReactNode; note?: ReactNode; after?: ReactNode }) {
  const { state, fail } = useStore();
  const [name, setName] = useState(() => myName(state));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) { setError("Nhập tên của bạn trước nhé."); return fail("Nhập tên của bạn trước nhé."); }
    setBusy(true);
    const problem = await send(name.trim());
    setBusy(false);
    if (problem) fail(problem);
  };
  return <form noValidate className={dialog.sync} onSubmit={(event) => void submit(event)}>
    {before}
    <Input label="Tên bạn bè sẽ thấy" value={name} error={error} maxLength={30} autoComplete="nickname" onChange={(event) => { setName(event.target.value); setError(null); }} />
    {note && <p className={dialog.note}>{note}</p>}
    <Button type="submit" loading={busy}>{label}</Button>
    {after && <p className={dialog.note}>{after}</p>}
  </form>;
}
