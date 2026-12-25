"use client";

import { useState, type ReactElement } from "react";
import { Button, Dialog } from "@/components/ui";
import { useNet, useStore } from "@/store/StoreProvider";
import styles from "./ProfileSheet.module.css";

/** Asks first: unlike the other rows, this cannot be undone. */
export function ForgetDialog({ title, trigger }: { title: string; trigger: ReactElement }) {
  const { state, act, notify, fail } = useStore();
  const { sync } = useNet();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const forget = async () => {
    setBusy(true);
    const problem = await sync.forget();
    setBusy(false);
    if (problem) return fail(problem);
    setOpen(false);
    // The pairs went too; keeping them here would send this side again.
    if (state.friends.length) act({ type: "clearFriends" });
    notify("Đã xóa khỏi máy chủ. Dữ liệu vẫn còn trên máy này.");
  };
  return <Dialog open={open} onOpenChange={setOpen} dismissible={!busy} title={title} trigger={trigger}
    description="Nội dung, ảnh và số bước trên máy chủ sẽ bị xóa ngay và không lấy lại được. Bạn bè và chuỗi cũng mất. Các máy ngừng đồng bộ, phần còn lại trên từng máy vẫn còn.">
    <div className={styles.sync}>
      <Button variant="danger" loading={busy} loadingLabel="Đang xóa…" onClick={() => void forget()}>Xóa khỏi máy chủ</Button>
      <Button variant="ghost" disabled={busy} onClick={() => setOpen(false)}>Giữ lại</Button>
    </div>
  </Dialog>;
}
