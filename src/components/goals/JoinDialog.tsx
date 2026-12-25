"use client";

import { ClipboardPaste, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button, Dialog, Input } from "@/components/ui";
import dialog from "@/components/layout/ProfileSheet.module.css";
import { newSyncCode, showSyncCode } from "@/lib/syncCode";
import { newId } from "@/store/model";
import { withoutSample } from "@/store/seed";
import { useStore } from "@/store/StoreProvider";
import { parseInvite, readShared, sendRow, type SharedGoal } from "@/store/together";
import rows from "@/components/ui/Rows.module.css";
import styles from "./Goals.module.css";

/** Joins a friend's goal from a link (#moi=…) or a pasted code: first shows what it is, then asks for a name. */
export function JoinDialog() {
  const { state, act, fail } = useStore();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [found, setFound] = useState<(SharedGoal & { code: string }) | null>(null);
  const [name, setName] = useState(() => state.goals.find((goal) => goal.together)?.together?.name ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const read = () => {
      const code = location.hash.includes("moi=") && parseInvite(location.hash);
      if (!code) return;
      history.replaceState(history.state, "", location.pathname);
      setTyped(showSyncCode(code));
      setFound(null);
      setOpen(true);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const stop = (problem: string) => { setError(problem); fail(problem); };
  const look = async (event: FormEvent) => {
    event.preventDefault();
    let text = typed;
    if (!text.trim()) {
      try { text = (await navigator.clipboard.readText()).slice(0, 300); } catch { /* not allowed: asked to paste by hand below */ }
      if (!text.trim()) return stop("Chưa có gì để dán. Bạn sao chép lời mời trước, hoặc dán tay vào ô nhé.");
      setTyped(text);
    }
    const code = parseInvite(text);
    if (!code) return stop("Lời mời chưa đúng, bạn dán lại cả liên kết nhé.");
    const mine = state.goals.find((goal) => goal.together?.code === code);
    if (mine) { setOpen(false); return router.push(`/preview/year/${mine.id}`); }
    setBusy(true);
    const result = await readShared(code);
    setBusy(false);
    if (typeof result === "string") return stop(result);
    setError(null);
    setFound({ ...result, code });
  };
  const join = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return stop("Nhập tên của bạn trước nhé.");
    const goal = { id: newId(), status: "active" as const, ...found!.goal, together: { code: found!.code, me: newSyncCode(), name: name.trim() } };
    setBusy(true);
    const problem = await sendRow(state, goal);
    setBusy(false);
    if (problem) return fail(problem);
    // Someone invited has just met the app: the sample would look like the friend's own goals.
    const own = withoutSample(state);
    act({ type: "load", state: { ...own, goals: [...own.goals, goal] } }, { message: `Đã vào “${goal.title}”.` });
    setOpen(false);
    router.push(`/preview/year/${goal.id}`);
  };

  return <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) { setFound(null); setTyped(""); setError(null); } }}
    title={found ? found.goal.title : "Vào mục tiêu của bạn bè"}
    description={found ? "Mọi người chỉ thấy tên bạn và tiến độ mục tiêu này." : "Sao chép liên kết bạn bè gửi, rồi dán vào đây."}
    trigger={<button type="button" className={rows.more}><UserPlus size={15} strokeWidth={2.4} aria-hidden="true" />Nhập lời mời</button>}>
    {found
      ? <form key="name" noValidate className={dialog.sync} onSubmit={(event) => void join(event)}>
          <ul role="list" className={styles.inside} aria-label="Đang có">{found.mates.map((mate, i) => <li key={i}><span className={styles.face} data-tone={i % 3} aria-hidden="true">{[...mate.name][0]?.toUpperCase()}</span>{mate.name}</li>)}</ul>
          <Input label="Tên bạn bè sẽ thấy" value={name} error={error} maxLength={30} autoComplete="nickname" onChange={(event) => { setName(event.target.value); setError(null); }} />
          <Button type="submit" loading={busy}>Tham gia</Button>
        </form>
      : <form key="code" noValidate className={dialog.sync} onSubmit={(event) => void look(event)}>
          <Input label="Lời mời" value={typed} error={error} maxLength={300} autoComplete="off" spellCheck={false} placeholder="Liên kết hoặc mã" onChange={(event) => { setTyped(event.target.value); setError(null); }} />
          <Button type="submit" loading={busy}>{typed.trim() ? "Xem lời mời" : <><ClipboardPaste size={18} aria-hidden="true" />Dán lời mời</>}</Button>
        </form>}
  </Dialog>;
}
