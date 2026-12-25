"use client";

import { JoinInvite } from "@/components/invite/JoinInvite";
import { newSyncCode } from "@/lib/syncCode";
import { readInvite, sendFriend } from "@/store/friends";
import { newId } from "@/store/model";
import { withoutSample } from "@/store/seed";
import { useStore } from "@/store/StoreProvider";
import { SEEN } from "./InviteDialog";

/** Joins a friend's streak. */
export function JoinFriend() {
  const { state, act } = useStore();
  return <JoinInvite kind="ban" title="Nhập lời mời"
    look={async (code) => { const { from, error } = await readInvite(code); return from ? { from } : error ?? "Không thấy lời mời này."; }}
    mine={(code) => { const friend = state.friends.find((entry) => entry.code === code); return friend && `/ban-be/${friend.id}`; }}
    show={({ from }) => ({ title: `${from} rủ bạn giữ chuỗi`, description: SEEN })}
    join={async (code, { from }, name) => {
      const friend = { id: newId(), code, me: newSyncCode(), name };
      const problem = await sendFriend(withoutSample(state), friend);
      if (problem) return problem;
      act({ type: "befriend", friend }, { message: `Từ giờ bạn giữ chuỗi cùng ${from}.` });
      return { page: `/ban-be/${friend.id}` };
    }} />;
}
