"use client";

import { Camera, CircleAlert, RotateCw, Undo2, X } from "lucide-react";
import Image from "next/image";
import { useRef } from "react";
import { usePhotoPicker } from "@/components/friends/usePhotoPicker";
import { FriendNotice } from "@/components/friends/FriendNotice";
import { useNewBuild } from "./useNewBuild";
import { useNet, useOverlay } from "@/store/StoreProvider";
import styles from "./Toast.module.css";

const icon = <Image src="/brand/grow-up-apple-icon.png" alt="" width={38} height={38} className={styles.icon} />;

/** App-wide feedback, like a phone notification: drops in at the top, swipe up to close. The live region stays mounted so screen readers announce changes; `aria-live` also keeps it audible while a dialog hides the page. */
export function Toast() {
  const { toast, undo, closeToast, saveFailed, sheet } = useOverlay();
  const { friends, people, crews } = useNet();
  const news = friends.notice ? friends : crews, notice = news.notice;
  const { pick, input } = usePhotoPicker();
  // Only when someone would see it.
  const canShare = !!people.known?.me && Object.values(friends.views).some((view) => view.friend);
  const [newBuild, later] = useNewBuild();
  const from = useRef<number | null>(null);
  return <>
    {input}
    <div role="status" aria-live="polite" data-toast className={styles.wrap}>
      {/* Above the toast, so a tick keeps its undo. */}
      {notice && !sheet && <FriendNotice key={notice.key} notice={notice} onClose={news.closeNotice} className={styles.toast} />}
      {toast && <div key={toast.message} className={styles.toast}
        onPointerDown={(event) => { from.current = event.clientY; }}
        onPointerMove={(event) => { if (from.current !== null && from.current - event.clientY > 16) { from.current = null; closeToast(); } }}
        onPointerUp={() => { from.current = null; }}>
        {toast.error ? <span className={styles.error}><CircleAlert size={22} aria-hidden="true" /></span> : icon}
        <p>{toast.message}</p>
        {toast.undo && <button type="button" onClick={undo} aria-label="Hoàn tác" title="Hoàn tác"><Undo2 size={19} strokeWidth={2} aria-hidden="true" /></button>}
        {toast.share && canShare && <button type="button" className={styles.camera} onClick={() => pick(toast.share)} aria-label="Chụp khoe bạn bè" title="Chụp khoe bạn bè"><Camera size={20} strokeWidth={2} aria-hidden="true" /></button>}
      </div>}
      {/* Waits its turn, and never covers a form being filled in. */}
      {newBuild && !toast && !notice && !sheet && <div className={styles.toast}>
        {icon}
        <p>Có bản mới</p>
        <button type="button" className={styles.reload} onClick={() => location.reload()}><RotateCw size={16} strokeWidth={2.2} aria-hidden="true" />Tải lại</button>
        <button type="button" className={styles.later} aria-label="Để sau" onClick={later}><X size={18} aria-hidden="true" /></button>
      </div>}
    </div>
    {/* Stays until saving works, so it sits at the bottom where it covers no header. */}
    {saveFailed && <div className={`${styles.wrap} ${styles.bottom}`}><div role="alert" className={styles.toast}>{icon}<p>Trình duyệt không cho lưu. Thay đổi sẽ mất khi đóng trang.</p></div></div>}
  </>;
}
