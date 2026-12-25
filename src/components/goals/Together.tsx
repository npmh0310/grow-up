"use client";

import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { NameForm } from "@/components/invite/NameForm";
import { SendInvite } from "@/components/invite/SendInvite";
import { Button, Dialog } from "@/components/ui";
import { newSyncCode } from "@/lib/syncCode";
import type { Goal } from "@/store/model";
import { useStore } from "@/store/StoreProvider";
import { mateRow, readShared, sendRow, type Mate } from "@/store/together";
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
  const { state, act } = useStore();
  const { together } = goal;
  return <Dialog title="Cùng làm với bạn bè" description="Bạn bè chỉ thấy tên bạn và tiến độ mục tiêu này."
    trigger={<Button size="sm" variant="ghost" className={styles.invite}><Plus size={16} aria-hidden="true" />Mời bạn</Button>}>
    {together
      ? <SendInvite kind="moi" code={together.code} text={`Cùng làm “${goal.title}” với mình trên Grow Up nhé.`} note="Bạn bè mở liên kết, hoặc vào Năm nay → Nhập lời mời rồi dán vào. Ai có mã đều vào được, tối đa 12 người.">
          <Button variant="ghost" onClick={() => act({ type: "put", list: "goals", item: { ...goal, together: undefined } }, { message: "Đã rời nhóm. Mục tiêu vẫn còn.", undo: true })}>Rời nhóm</Button>
        </SendInvite>
      : <NameForm label="Tạo lời mời" send={async (name) => {
          const shared = { ...goal, together: { code: newSyncCode(), me: newSyncCode(), name } };
          const problem = await sendRow(state, shared);
          if (!problem) act({ type: "put", list: "goals", item: shared });
          return problem;
        }} />}
  </Dialog>;
}
