"use client";

import { Copy, RefreshCw } from "lucide-react";
import { useState, type FormEvent, type ReactElement } from "react";
import { Button, Dialog, Input } from "@/components/ui";
import { showSyncCode } from "@/lib/syncCode";
import { useNet, useStore } from "@/store/StoreProvider";
import styles from "./ProfileSheet.module.css";

/** Links devices with one shared code instead of an account. */
export function SyncDialog({ trigger, onOpenChange }: { trigger: ReactElement; onOpenChange?: (open: boolean) => void }) {
  const { state, notify, fail } = useStore();
  const { sync } = useNet();
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"create" | "join" | "renew" | null>(null);
  const [asking, setAsking] = useState(false);

  const start = async (kind: "create" | "join") => {
    setBusy(kind);
    const problem = await (kind === "create" ? sync.create() : sync.join(typed));
    setBusy(null);
    setError(kind === "join" ? problem : null);
    if (problem) return fail(problem);
    setTyped("");
    notify(kind === "create" ? "Đã tạo mã. Nhập mã này ở máy kia nhé." : "Đã nối, dữ liệu hai máy đã gộp lại.");
  };
  const renew = async () => {
    setBusy("renew");
    const problem = await sync.renew();
    setBusy(null);
    if (problem) return fail(problem);
    setAsking(false);
    notify("Đã đổi mã. Mã cũ không còn dùng được.");
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(showSyncCode(sync.code!)); notify("Đã chép mã."); }
    catch { fail("Máy không cho chép, bạn chọn mã rồi chép tay nhé."); }
  };

  return <Dialog title={asking ? "Đổi mã mới" : "Đồng bộ các máy"} trigger={trigger} dismissible={busy !== "renew"} onOpenChange={(open) => { if (!open) setAsking(false); onOpenChange?.(open); }}
    description={asking ? "Mã cũ ngừng dùng ngay, dữ liệu giữ nguyên." : sync.code ? "Mở Grow Up ở máy kia, vào Cá nhân → Đồng bộ các máy, rồi nhập mã này." : "Dùng chung dữ liệu giữa điện thoại và máy tính, không cần tài khoản."}>
    {sync.code && asking
      ? <div className={styles.sync}>
          <p className={styles.note}>Trên các máy khác, bạn {sync.account ? "đăng nhập lại" : "nhập mã mới"}. Nếu có gửi số bước từ iPhone, chép lại liên kết vào Phím tắt.</p>
          <Button loading={busy === "renew"} loadingLabel="Đang đổi…" onClick={() => void renew()}><RefreshCw size={18} aria-hidden="true" />Đổi sang mã mới</Button>
          <Button variant="ghost" disabled={busy === "renew"} onClick={() => setAsking(false)}>Giữ mã này</Button>
        </div>
    : sync.code
      ? <div className={styles.sync}>
          <p className={styles.code}>{showSyncCode(sync.code)}</p>
          <Button onClick={() => void copy()}><Copy size={18} aria-hidden="true" />Chép mã</Button>
          <p className={styles.note}>Ai có mã này đều xem và sửa được dữ liệu của bạn. Hãy cất mã ở chỗ an toàn, vì mất hết máy thì chỉ còn mã để lấy lại.</p>
          <Button variant="ghost" onClick={() => setAsking(true)}>Lộ mã? Đổi mã mới</Button>
          <Button variant="ghost" onClick={() => { sync.stop(); notify("Máy này đã ngừng đồng bộ. Dữ liệu vẫn còn."); }}>Ngừng đồng bộ máy này</Button>
        </div>
      : <div className={styles.sync}>
          <Button loading={busy === "create"} disabled={!!busy} onClick={() => void start("create")}>Tạo mã trên máy này</Button>
          <p className={styles.or}>hoặc máy kia đã có mã</p>
          <form noValidate className={styles.sync} onSubmit={(event: FormEvent) => { event.preventDefault(); void start("join"); }}>
            <Input label="Mã từ máy kia" value={typed} error={error} onChange={(event) => { setTyped(event.target.value); setError(null); }}
              placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" autoCapitalize="characters" autoComplete="off" spellCheck={false} maxLength={60} />
            <Button type="submit" variant="secondary" loading={busy === "join"} disabled={!!busy || !typed.trim()}>Nối máy này</Button>
          </form>
          {state.sample && <p className={styles.note}>Khi nối, dữ liệu mẫu trên máy này được bỏ. Những gì bạn tự thêm vẫn giữ.</p>}
        </div>}
  </Dialog>;
}
