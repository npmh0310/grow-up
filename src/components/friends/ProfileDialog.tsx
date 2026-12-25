"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Button, Checkbox, Dialog, Input } from "@/components/ui";
import dialog from "@/components/layout/ProfileSheet.module.css";
import rows from "@/components/ui/Rows.module.css";
import { parseHandle, suggestHandle } from "@/lib/handle";
import { myName } from "@/store/invite";
import { useNet, useStore } from "@/store/StoreProvider";
import styles from "./Friends.module.css";

/** Makes the name friends can search for, or changes it. */
export function ProfileDialog({ trigger }: { trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { people } = useNet();
  return <Dialog open={open} onOpenChange={setOpen} trigger={trigger} title={people.known?.me ? "Sửa hồ sơ" : "Tạo tên riêng"}
    description="Bạn bè gõ đúng @tên riêng là thấy bạn. Người khác không xem được danh sách.">
    <ProfileForm done={() => setOpen(false)} />
  </Dialog>;
}

function ProfileForm({ done }: { done: () => void }) {
  const { state, notify, fail } = useStore();
  const { people } = useNet();
  const known = people.known;
  const [name, setName] = useState(() => known?.me?.name ?? myName(state));
  // Follows the name until it is typed by hand.
  const [typed, setTyped] = useState<string | null>(known?.me?.handle ?? null);
  const [open, setOpen] = useState(known?.me?.open ?? true);
  const [error, setError] = useState<{ on: "name" | "handle"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const handle = typed ?? suggestHandle(name);

  const stop = (on: "name" | "handle", text: string) => { setError({ on, text }); fail(text); };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return stop("name", "Nhập tên của bạn trước nhé.");
    if (!parseHandle(handle)) return stop("handle", "Tên riêng gồm 3 đến 20 chữ không dấu, số, dấu chấm hoặc gạch dưới.");
    setBusy(true);
    const problem = await people.save({ name: name.trim(), handle, open });
    setBusy(false);
    if (problem) return stop("handle", problem);
    notify(known?.me ? "Đã lưu hồ sơ." : `Bạn bè tìm @${parseHandle(handle)} là thấy bạn.`);
    done();
  };
  return <form noValidate className={dialog.sync} onSubmit={(event) => void submit(event)}>
    <Input label="Tên bạn bè sẽ thấy" value={name} error={error?.on === "name" && error.text} maxLength={30} autoComplete="nickname" onChange={(event) => { setName(event.target.value); setError(null); }} />
    <Input label="Tên riêng" value={`@${handle}`} error={error?.on === "handle" && error.text} maxLength={21} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={(event) => { setTyped(event.target.value.replace(/^@+/, "")); setError(null); }} />
    <Checkbox label="Cho bạn bè tìm thấy tôi" checked={open} onChange={(event) => setOpen(event.target.checked)} />
    <Button type="submit" loading={busy}>Lưu</Button>
    {!!known?.blocked.length && <section aria-label="Đã chặn">
      <h3 className={rows.heading}>Đã chặn</h3>
      <ul role="list" className={styles.list}>{known.blocked.map((person) => <li key={person.handle}>
        <span className={rows.rowText}><b className={styles.name}><span>{person.name}</span></b><span className={rows.muted}>@{person.handle}</span></span>
        <Button size="sm" variant="secondary" onClick={() => void people.settle("unblock", person.handle).then((problem) => problem ? fail(problem) : notify(`Đã bỏ chặn ${person.name}.`))}>Bỏ chặn</Button>
      </li>)}</ul>
    </section>}
  </form>;
}
