"use client";

import { useState, type ReactElement } from "react";
import { Button, Dialog } from "@/components/ui";
import { useStore } from "@/store/StoreProvider";
import styles from "./ProfileSheet.module.css";

/** Asks first: unlike the other rows, this cannot be undone. */
export function ForgetDialog({ title, trigger }: { title: string; trigger: ReactElement }) {
  const { sync, notify, fail } = useStore();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const forget = async () => {
    setBusy(true);
    const problem = await sync.forget();
    setBusy(false);
    if (problem) return fail(problem);
    setOpen(false);
    notify("Đã xóa khỏi máy chủ. Dữ liệu vẫn còn trên máy này.");
  };
  return <Dialog open={open} onOpenChange={setOpen} dismissible={!busy} title={title} trigger={trigger}
    description="Nội dung, ảnh và số bước trên máy chủ sẽ bị xóa ngay và không lấy lại được. Các máy của bạn ngừng đồng bộ, dữ liệu trên từng máy vẫn còn.">
    <div className={styles.sync}>
      <Button variant="danger" loading={busy} loadingLabel="Đang xóa…" onClick={() => void forget()}>Xóa khỏi máy chủ</Button>
      <Button variant="ghost" disabled={busy} onClick={() => setOpen(false)}>Giữ lại</Button>
    </div>
  </Dialog>;
}
