"use client";

import { useState, type ReactNode } from "react";
import dialog from "@/components/layout/ProfileSheet.module.css";
import { Button, Dialog } from "@/components/ui";
import { REASONS } from "@/lib/words";
import { useNet, useStore } from "@/store/StoreProvider";

/** Asks why, then sends the report with `send`; the thing is hidden from this person afterwards. Opens from `trigger`. */
export function Report({ title, send, trigger, done }: { title: string; send: (code: string, reason: string) => Promise<string | null>; trigger: ReactNode; done?: () => void }) {
  const { notify, fail } = useStore();
  const { sync } = useNet();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const report = async (reason: string) => {
    setBusy(reason);
    const problem = await send(sync.code!, reason);
    setBusy(null);
    if (problem) return fail(problem);
    setOpen(false);
    done?.();
    notify("Đã báo. Bạn sẽ không thấy nội dung này nữa.");
  };
  return <Dialog open={open} onOpenChange={setOpen} trigger={trigger} title={title} description="Chọn lý do. Người kia không được báo là bạn đã gửi.">
    <div className={dialog.sync}>
      {REASONS.map((one) => <Button key={one.id} variant="secondary" loading={busy === one.id} disabled={!!busy && busy !== one.id} onClick={() => void report(one.id)}>{one.label}</Button>)}
    </div>
  </Dialog>;
}
