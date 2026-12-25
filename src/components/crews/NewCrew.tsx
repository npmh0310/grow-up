"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { Face } from "@/components/friends/Face";
import { Button, Dialog, Input } from "@/components/ui";
import rows from "@/components/ui/Rows.module.css";
import { newId } from "@/store/model";
import type { Someone } from "@/store/people";
import { useNet, useStore } from "@/store/StoreProvider";
import styles from "./Crews.module.css";

export function NewCrew({ trigger }: { trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  return <Dialog open={open} onOpenChange={setOpen} title="Nhóm mới" trigger={trigger}><Form close={() => setOpen(false)} /></Dialog>;
}

function Form({ close }: { close: () => void }) {
  const { fail } = useStore();
  const { crews } = useNet();
  const router = useRouter();
  // Stays the same when sent again, so a lost answer makes no second group.
  const [id] = useState(newId);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [add, setAdd] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (!name.trim()) { setError("Đặt tên nhóm trước nhé."); return fail("Đặt tên nhóm trước nhé."); }
    setBusy(true);
    const problem = await crews.send({ create: { id, name: name.trim(), add } });
    setBusy(false);
    if (problem) return fail(problem);
    close();
    router.push(`/ban-be/nhom/${id}`);
  };
  return <form noValidate className={styles.form} onSubmit={(event) => void submit(event)}>
    <Input label="Tên nhóm" placeholder="Hội dậy sớm" value={name} error={error} maxLength={40} autoComplete="off" data-autofocus onChange={(event) => { setName(event.target.value); setError(null); }} />
    <PeoplePicker people={crews.view?.friends ?? []} picked={add} onPick={(handle) => setAdd((shown) => shown.includes(handle) ? shown.filter((one) => one !== handle) : [...shown, handle])} />
    <Button type="submit" fullWidth loading={busy}>Tạo nhóm</Button>
  </form>;
}

export function PeoplePicker({ people, picked, onPick }: { people: Someone[]; picked: string[]; onPick: (handle: string) => void }) {
  if (!people.length) return <p className={rows.muted}>Chỉ thêm được người follow qua lại với bạn. Follow thêm bạn ở mục Mọi người nhé.</p>;
  return <ul role="list" className={styles.picker} aria-label="Thêm vào nhóm">{people.map(({ handle, name }) => {
    const on = picked.includes(handle);
    return <li key={handle}><button type="button" className={rows.open} aria-pressed={on} onClick={() => onPick(handle)}>
      <Face name={name} size={36} /><span className={rows.rowText}><span className={rows.rowTitle}>{name}</span><span className={rows.muted}>@{handle}</span></span>
      <span className={rows.mark} data-done={on || undefined}>{on && <Check size={13} strokeWidth={3} aria-hidden="true" />}</span>
    </button></li>;
  })}</ul>;
}
