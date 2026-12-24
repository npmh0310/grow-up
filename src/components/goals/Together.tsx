"use client";

import { Plus, Send } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Button, Dialog, Input } from "@/components/ui";
import dialog from "@/components/layout/ProfileSheet.module.css";
import { newSyncCode, showSyncCode } from "@/lib/syncCode";
import type { Goal } from "@/store/model";
import { useStore } from "@/store/StoreProvider";
import { inviteLink, mateRow, readShared, sendRow, type Mate } from "@/store/together";
import styles from "./Goals.module.css";

/** Friends on the same goal. Our own row comes from this device, so it is never behind. */
export function Together({ goal }: { goal: Goal }) {
  const { state } = useStore();
  const [others, setOthers] = useState<Mate[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const { code, me } = goal.together ?? {};

  useEffect(() => {
    if (!code) return;
    let gone = false;
    const load = async () => {
      if (document.hidden) return;
      const found = await readShared(code, me);
      if (gone) return;
      if (typeof found === "string") return setProblem(found);
      setProblem(null);
      setOthers(found.mates.filter((mate) => !mate.me));
    };
    void load();
    document.addEventListener("visibilitychange", load);
    return () => { gone = true; document.removeEventListener("visibilitychange", load); };
  }, [code, me]);

  if (!code && goal.status !== "active") return null;
  const mates = [{ name: "Bạn", me: true, ...mateRow(state, goal) }, ...others].sort((a, b) => b.percent - a.percent);
  return <section aria-labelledby="together" className={styles.together}>
    <div className={styles.heading}><h2 id="together">Cùng làm</h2><InviteDialog goal={goal} /></div>
    {code && <ul role="list" className={styles.mates}>{mates.map((mate, index) => <li key={index} data-me={mate.me || undefined}>
      <span className={styles.face} data-tone={mate.me ? undefined : [...mate.name].reduce((sum, letter) => sum + letter.codePointAt(0)!, 0) % 2 + 1} aria-hidden="true">{[...mate.name][0].toUpperCase()}</span>
      <span className={styles.mateName}>{mate.name}</span>
      <span className={styles.value}>{mate.label}</span>
      <span className={styles.bar} role="img" aria-label={`${mate.percent}%`}><i style={{ width: `${mate.percent}%` }} /></span>
    </li>)}</ul>}
    {code && (problem ? <p className={styles.muted}>{problem}</p> : others.length === 0 && <p className={styles.muted}>Chưa có ai vào. Gửi lời mời cho bạn bè nhé.</p>)}
  </section>;
}

function InviteDialog({ goal }: { goal: Goal }) {
  const { state, act, notify, fail } = useStore();
  const [name, setName] = useState(() => state.goals.find((entry) => entry.together)?.together?.name ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { together } = goal;

  const start = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) { setError("Nhập tên của bạn trước nhé."); return fail("Nhập tên của bạn trước nhé."); }
    const shared = { ...goal, together: { code: newSyncCode(), me: newSyncCode(), name: name.trim() } };
    setBusy(true);
    const problem = await sendRow(state, shared);
    setBusy(false);
    if (problem) return fail(problem);
    act({ type: "put", list: "goals", item: shared });
  };
  const send = async () => {
    const text = `Cùng làm “${goal.title}” với mình trên Grow Up nhé.`;
    const url = inviteLink(together!.code);
    try {
      if (navigator.share) await navigator.share({ text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); notify("Đã chép lời mời, bạn dán vào tin nhắn nhé."); }
    } catch (problem) {
      if ((problem as Error).name !== "AbortError") fail("Máy không cho gửi, bạn chọn mã rồi chép tay nhé.");
    }
  };

  return <Dialog title="Cùng làm với bạn bè" description="Bạn bè chỉ thấy tên bạn và tiến độ mục tiêu này."
    trigger={<Button size="sm" variant="ghost" className={styles.invite}><Plus size={16} aria-hidden="true" />Mời bạn</Button>}>
    {together
      ? <div className={dialog.sync}>
          <Button onClick={() => void send()}><Send size={18} aria-hidden="true" />Gửi lời mời</Button>
          <p className={dialog.code}>{showSyncCode(together.code)}</p>
          <p className={dialog.note}>Bạn bè mở liên kết, hoặc vào Năm nay → Nhập lời mời rồi dán vào. Ai có mã đều vào được, tối đa 12 người.</p>
          <Button variant="ghost" onClick={() => act({ type: "put", list: "goals", item: { ...goal, together: undefined } }, { message: "Đã rời nhóm. Mục tiêu vẫn còn.", undo: true })}>Rời nhóm</Button>
        </div>
      : <form noValidate className={dialog.sync} onSubmit={(event) => void start(event)}>
          <Input label="Tên bạn bè sẽ thấy" value={name} error={error} maxLength={30} autoComplete="nickname" onChange={(event) => { setName(event.target.value); setError(null); }} />
          <Button type="submit" loading={busy}>Tạo lời mời</Button>
        </form>}
  </Dialog>;
}
