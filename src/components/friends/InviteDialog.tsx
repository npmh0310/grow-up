"use client";

import { Send } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button, Dialog, Input, TextLink } from "@/components/ui";
import dialog from "@/components/layout/ProfileSheet.module.css";
import { newSyncCode, showSyncCode } from "@/lib/syncCode";
import { friendLink, sendFriend } from "@/store/friends";
import { newId, type AppState, type Friend } from "@/store/model";
import { withoutSample } from "@/store/seed";
import { useStore } from "@/store/StoreProvider";

export const SEEN = "Bạn của bạn thấy tên bạn, thói quen hôm nay và số việc. Tên việc thì không.";
/** The name used before, so it is asked for once. */
export const myName = (state: AppState) => state.friends.at(-1)?.name ?? state.goals.find((goal) => goal.together)?.together?.name ?? "";
/** The sample's habits must never reach a friend. */
export const withFriend = (state: AppState, friend: Friend): AppState => { const own = withoutSample(state); return { ...own, friends: [...own.friends, friend] }; };

/** Makes an invitation for one friend, or shows one again when `friend` is given. */
export function InviteDialog({ trigger, friend }: { trigger: ReactNode; friend?: Friend }) {
  const { state, act, notify, fail } = useStore();
  const [open, setOpen] = useState(false);
  const [made, setMade] = useState<Friend | null>(null);
  const [name, setName] = useState(() => myName(state));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const invited = friend ?? made;

  const start = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) { setError("Nhập tên của bạn trước nhé."); return fail("Nhập tên của bạn trước nhé."); }
    const next = { id: newId(), code: newSyncCode(), me: newSyncCode(), name: name.trim() };
    setBusy(true);
    const problem = await sendFriend(withoutSample(state), next);
    setBusy(false);
    if (problem) return fail(problem);
    act({ type: "load", state: withFriend(state, next) });
    setMade(next);
  };
  const send = async () => {
    const text = "Cùng mình giữ chuỗi trên Grow Up nhé.", url = friendLink(invited!.code);
    try {
      if (navigator.share) await navigator.share({ text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); notify("Đã chép lời mời, bạn dán vào tin nhắn nhé."); }
    } catch (problem) {
      if ((problem as Error).name !== "AbortError") fail("Máy không cho gửi, bạn chọn mã rồi chép tay nhé.");
    }
  };

  return <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) { setMade(null); setError(null); } }} trigger={trigger}
    title="Rủ bạn giữ chuỗi" description="Mỗi người làm việc của mình. Ngày nào cả hai cùng xong ít nhất một thứ thì chuỗi thêm một ngày.">
    {invited
      ? <div className={dialog.sync}>
          <Button onClick={() => void send()}><Send size={18} aria-hidden="true" />Gửi lời mời</Button>
          <p className={dialog.code}>{showSyncCode(invited.code)}</p>
          <p className={dialog.note}>Lời mời này dành cho một người. Ai mở trước thì vào trước.</p>
        </div>
      : <form noValidate className={dialog.sync} onSubmit={(event) => void start(event)}>
          <Input label="Tên bạn bè sẽ thấy" value={name} error={error} maxLength={30} autoComplete="nickname" onChange={(event) => { setName(event.target.value); setError(null); }} />
          <p className={dialog.note}>{SEEN}</p>
          <Button type="submit" loading={busy}>Tạo lời mời</Button>
          <p className={dialog.note}>Đã có lời mời? <TextLink href="/preview/friends">Nhập ở trang Bạn bè</TextLink></p>
        </form>}
  </Dialog>;
}
