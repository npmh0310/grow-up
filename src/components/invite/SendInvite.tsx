"use client";

import { Send } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui";
import dialog from "@/components/layout/ProfileSheet.module.css";
import { showSyncCode } from "@/lib/syncCode";
import { inviteLink, type InviteKind } from "@/store/invite";
import { useStore } from "@/store/StoreProvider";

/** A made invitation: hand it to the phone's share sheet, or copy it where there is none. */
export function SendInvite({ kind, code, text, note, children }: { kind: InviteKind; code: string; text: string; note: string; children?: ReactNode }) {
  const { notify, fail } = useStore();
  const send = async () => {
    const url = inviteLink(kind, code);
    try {
      if (navigator.share) await navigator.share({ text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); notify("Đã chép lời mời, bạn dán vào tin nhắn nhé."); }
    } catch (problem) {
      if ((problem as Error).name !== "AbortError") fail("Máy không cho gửi, bạn chọn mã rồi chép tay nhé.");
    }
  };
  return <div className={dialog.sync}>
    <Button onClick={() => void send()}><Send size={18} aria-hidden="true" />Gửi lời mời</Button>
    <p className={dialog.code}>{showSyncCode(code)}</p>
    <p className={dialog.note}>{note}</p>
    {children}
  </div>;
}
