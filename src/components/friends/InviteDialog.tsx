"use client";

import { useState, type ReactNode } from "react";
import { NameForm } from "@/components/invite/NameForm";
import { SendInvite } from "@/components/invite/SendInvite";
import { Dialog, TextLink } from "@/components/ui";
import { newSyncCode } from "@/lib/syncCode";
import { sendFriend } from "@/store/friends";
import { newId, type Friend } from "@/store/model";
import { withoutSample } from "@/store/seed";
import { useStore } from "@/store/StoreProvider";

export const SEEN = "Bạn của bạn thấy tên bạn, thói quen hôm nay và số việc. Tên việc thì không.";

/** Makes an invitation for one friend, or shows one again when `friend` is given. */
export function InviteDialog({ trigger, friend }: { trigger: ReactNode; friend?: Friend }) {
  const { state, act } = useStore();
  const [made, setMade] = useState<Friend | null>(null);
  const invited = friend ?? made;

  return <Dialog onOpenChange={(open) => { if (!open) setMade(null); }} trigger={trigger}
    title="Rủ bạn giữ chuỗi" description="Mỗi người làm việc của mình. Ngày nào cả hai cùng xong ít nhất một thứ thì chuỗi thêm một ngày.">
    {invited
      ? <SendInvite kind="ban" code={invited.code} text="Cùng mình giữ chuỗi trên Grow Up nhé." note="Lời mời này dành cho một người. Ai mở trước thì vào trước." />
      : <NameForm label="Tạo lời mời" note={SEEN} after={<>Đã có lời mời? <TextLink href="/ban-be">Nhập ở trang Bạn bè</TextLink></>} send={async (name) => {
          const next = { id: newId(), code: newSyncCode(), me: newSyncCode(), name };
          const problem = await sendFriend(withoutSample(state), next);
          if (problem) return problem;
          act({ type: "befriend", friend: next });
          setMade(next);
          return null;
        }} />}
  </Dialog>;
}
