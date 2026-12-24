"use client";

import { CircleAlert, Undo2 } from "lucide-react";
import Image from "next/image";
import { useRef } from "react";
import { useStore } from "@/store/StoreProvider";
import styles from "./Toast.module.css";

const icon = <Image src="/brand/grow-up-apple-icon.png" alt="" width={38} height={38} className={styles.icon} />;

/** App-wide feedback, like a phone notification: drops in at the top, swipe up to close. The live region stays mounted so screen readers announce changes; `aria-live` also keeps it audible while a dialog hides the page. */
export function Toast() {
  const { toast, undo, closeToast, saveFailed } = useStore();
  const from = useRef<number | null>(null);
  return <>
    <div role="status" aria-live="polite" data-toast className={styles.wrap}>
      {toast && <div key={toast.message} className={styles.toast}
        onPointerDown={(event) => { from.current = event.clientY; }}
        onPointerMove={(event) => { if (from.current !== null && from.current - event.clientY > 16) { from.current = null; closeToast(); } }}
        onPointerUp={() => { from.current = null; }}>
        {toast.error ? <span className={styles.error}><CircleAlert size={22} aria-hidden="true" /></span> : icon}
        <p>{toast.message}</p>
        {toast.undo && <button type="button" onClick={undo} aria-label="Hoàn tác" title="Hoàn tác"><Undo2 size={19} strokeWidth={2} aria-hidden="true" /></button>}
      </div>}
    </div>
    {/* Stays until saving works, so it sits at the bottom where it covers no header. */}
    {saveFailed && <div className={`${styles.wrap} ${styles.bottom}`}><div role="alert" className={styles.toast}>{icon}<p>Trình duyệt không cho lưu. Thay đổi sẽ mất khi đóng trang.</p></div></div>}
  </>;
}
