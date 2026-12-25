"use client";

import { ClipboardPaste, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button, Dialog, Input } from "@/components/ui";
import dialog from "@/components/layout/ProfileSheet.module.css";
import rows from "@/components/ui/Rows.module.css";
import { newSyncCode, showSyncCode } from "@/lib/syncCode";
import { parseFriendInvite, readInvite, sendFriend } from "@/store/friends";
import { newId } from "@/store/model";
import { withoutSample } from "@/store/seed";
import { useStore } from "@/store/StoreProvider";
import { myName, SEEN, withFriend } from "./InviteDialog";

/** Takes an invitation from a link (#ban=…) or a pasted code: first shows who sent it, then asks for a name. */
export function JoinFriend() {
  const { state, act, fail } = useStore();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [found, setFound] = useState<{ code: string; from: string } | null>(null);
  const [name, setName] = useState(() => myName(state));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const read = () => {
      const code = location.hash.includes("ban=") && parseFriendInvite(location.hash);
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
    const code = parseFriendInvite(text);
    if (!code) return stop("Lời mời chưa đúng, bạn dán lại cả liên kết nhé.");
    const mine = state.friends.find((friend) => friend.code === code);
    if (mine) { setOpen(false); return router.push(`/preview/friends/${mine.id}`); }
    setBusy(true);
    const { from, error: problem } = await readInvite(code);
    setBusy(false);
    if (!from) return stop(problem ?? "Không thấy lời mời này.");
    setError(null);
    setFound({ code, from });
  };
  const join = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return stop("Nhập tên của bạn trước nhé.");
    const friend = { id: newId(), code: found!.code, me: newSyncCode(), name: name.trim() };
    setBusy(true);
    const problem = await sendFriend(withoutSample(state), friend);
    setBusy(false);
    if (problem) return fail(problem);
    act({ type: "load", state: withFriend(state, friend) }, { message: `Từ giờ bạn giữ chuỗi cùng ${found!.from}.` });
    setOpen(false);
    router.push(`/preview/friends/${friend.id}`);
  };

  return <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) { setFound(null); setTyped(""); setError(null); } }}
    title={found ? `${found.from} rủ bạn giữ chuỗi` : "Nhập lời mời"}
    description={found ? SEEN : "Sao chép liên kết bạn bè gửi, rồi dán vào đây."}
    trigger={<button type="button" className={rows.more}><UserPlus size={15} strokeWidth={2.4} aria-hidden="true" />Nhập lời mời</button>}>
    {found
      ? <form key="name" noValidate className={dialog.sync} onSubmit={(event) => void join(event)}>
          <Input label="Tên bạn bè sẽ thấy" value={name} error={error} maxLength={30} autoComplete="nickname" onChange={(event) => { setName(event.target.value); setError(null); }} />
          <Button type="submit" loading={busy}>Tham gia</Button>
        </form>
      : <form key="code" noValidate className={dialog.sync} onSubmit={(event) => void look(event)}>
          <Input label="Lời mời" value={typed} error={error} maxLength={300} autoComplete="off" spellCheck={false} placeholder="Liên kết hoặc mã" onChange={(event) => { setTyped(event.target.value); setError(null); }} />
          <Button type="submit" loading={busy}>{typed.trim() ? "Xem lời mời" : <><ClipboardPaste size={18} aria-hidden="true" />Dán lời mời</>}</Button>
        </form>}
  </Dialog>;
}
