"use client";

import { ChevronRight, Download, Eraser, Footprints, History, LogIn, LogOut, MessageSquareHeart, RefreshCw, ShieldCheck, Sparkles, Trash2, Upload, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, type ReactNode, type RefObject } from "react";
import { FeedbackDialog } from "@/components/feedback/FeedbackDialog";
import { Dialog } from "@/components/ui";
import rows from "@/components/ui/Rows.module.css";
import { activeGoals, photosOf } from "@/store/model";
import { emptyState, withoutSample } from "@/store/seed";
import { parseState } from "@/store/storage";
import { recapYear } from "@/components/recap/yearStats";
import { useNet, useStore } from "@/store/StoreProvider";
import { FULL } from "@/store/useSync";
import { ForgetDialog } from "./ForgetDialog";
import { HealthDialog } from "./HealthDialog";
import { SyncDialog } from "./SyncDialog";
import { ThemePicker } from "./ThemePicker";
import styles from "./ProfileSheet.module.css";

const SYNC_NOTE = { busy: "Đang đồng bộ…", ok: "Đã đồng bộ giữa các máy.", offline: "Chưa có mạng, sẽ đồng bộ sau.", error: "Chưa đồng bộ được. Dữ liệu vẫn còn trên máy này.", ...FULL };

/** Settings-style rows behind the avatar. The main screens stay in the tab bar; `nav` fills in where there is no tab bar. */
export function ProfileSheet({ open, onOpenChange, opener, nav }: { open: boolean; onOpenChange: (open: boolean) => void; opener: RefObject<HTMLElement | null>; nav?: ReactNode }) {
  const { state, today, act, notify, fail, canSignIn } = useStore();
  const { sync, people } = useNet();
  const file = useRef<HTMLInputElement>(null);
  const close = () => onOpenChange(false);
  const forgetLabel = sync.account !== null ? "Xóa tài khoản" : "Xóa dữ liệu trên máy chủ";

  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: `grow-up-${today}.json` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify(photosOf(state).length ? "Đã lưu ra file, không kèm ảnh." : "Đã lưu một bản sao ra file.");
  };
  const restore = async (picked: File | undefined) => {
    if (!picked) return;
    const next = parseState(await picked.text());
    if (!next) return fail("File này không phải bản sao của Grow Up. Dữ liệu hiện tại giữ nguyên.");
    // Friends since that file stay: leaving them ends the streak on the server, which undo cannot bring back.
    const friends = [...state.friends, ...next.friends.filter((friend) => !state.friends.some(({ code }) => code === friend.code))];
    act({ type: "load", state: { ...next, friends } }, { message: "Đã mở dữ liệu từ file.", undo: true });
    close();
  };

  return <Dialog open={open} onOpenChange={onOpenChange} title="Cá nhân" finalFocusRef={opener} className={styles.sheet}>
    <div className={styles.content}>
      <Link href="/ho-so" className={styles.card} onClick={close}>
        <Image src="/brand/grow-up-symbol.webp" alt="" width={52} height={52} />
        <p><b>{state.sample ? "Đang xem dữ liệu mẫu" : people.known?.me?.name ?? "Hành trình của bạn"}</b>
          {activeGoals(state).length} mục tiêu · {state.habits.length} thói quen · {state.life.length} điều{sync.account && <><br />{sync.account}</>}</p>
        <ChevronRight size={17} aria-hidden="true" className={styles.chevron} />
      </Link>

      {nav && <div className={styles.nav}>{nav}</div>}

      <ul role="list" className={styles.group}>
        <li><Link href="/nhin-lai-tuan" className={styles.row} onClick={close}><Inner icon={History} tone={1} label="Nhìn lại tuần" /></Link></li>
        <li><Link href="/tong-ket" className={styles.row} onClick={close}><Inner icon={Sparkles} tone={2} label={`Tổng kết năm ${recapYear(today)}`} /></Link></li>
        <li><FeedbackDialog trigger={<button type="button" className={styles.row}><Inner icon={MessageSquareHeart} tone={0} label="Góp ý" /></button>} /></li>
        <li><Link href="/privacy" className={styles.row} onClick={close}><Inner icon={ShieldCheck} tone={1} label="Quyền riêng tư" /></Link></li>
      </ul>

      <ThemePicker />

      <section aria-labelledby="data-title">
        <h2 id="data-title" className={styles.label}>Dữ liệu</h2>
        <ul role="list" className={styles.group}>
          {canSignIn && <li>{sync.account !== null
            ? <button type="button" className={styles.row} onClick={() => { sync.stop(); notify("Đã đăng xuất. Dữ liệu vẫn còn trên máy này."); }}><Inner icon={LogOut} tone={2} label="Đăng xuất" /></button>
            : <Link href="/login" className={styles.row} onClick={close}><Inner icon={LogIn} tone={2} label="Đăng nhập" /></Link>}</li>}
          <li><SyncDialog trigger={<button type="button" className={styles.row}><Inner icon={RefreshCw} tone={0} label="Đồng bộ các máy" /></button>} /></li>
          {/* The sheet only opens after a tap, so the server never draws this. */}
          {!/Android/.test(navigator.userAgent) && <li><HealthDialog trigger={<button type="button" className={styles.row}><Inner icon={Footprints} tone={1} label="Số bước từ iPhone" /></button>} /></li>}
          <li><button type="button" className={styles.row} onClick={download}><Inner icon={Download} tone={1} label="Lưu ra file" /></button></li>
          <li><button type="button" className={styles.row} onClick={() => file.current?.click()}><Inner icon={Upload} tone={2} label="Mở từ file" /></button></li>
          {/* No confirm step: the toast can undo it. */}
          <li><button type="button" className={styles.row} data-danger={!state.sample || undefined} onClick={() => {
            // Friends stay: the server drops a streak at once, and undo could not bring it back.
            act({ type: "load", state: state.sample ? withoutSample(state) : { ...emptyState(), friends: state.friends } }, { message: state.sample ? "Đã xóa dữ liệu mẫu." : "Đã xóa sạch để bắt đầu mới.", undo: true }); close(); }}>
            <Inner icon={Eraser} tone={0} label={state.sample ? "Xóa mẫu, bắt đầu của mình" : sync.code ? "Xóa hết trên mọi máy" : "Xóa hết, bắt đầu lại"} />
          </button></li>
          {sync.code && <li><ForgetDialog title={forgetLabel} trigger={<button type="button" className={styles.row} data-danger><Inner icon={Trash2} tone={2} label={forgetLabel} /></button>} /></li>}
        </ul>
        <p className={styles.note} role={sync.code ? "status" : undefined}>{sync.code ? SYNC_NOTE[sync.status] : "Mọi thay đổi chỉ lưu trên máy này."}</p>
        <input ref={file} type="file" accept="application/json,.json" hidden aria-label="Chọn file dữ liệu" onChange={(event) => { void restore(event.target.files?.[0]); event.target.value = ""; }} />
      </section>
    </div>
  </Dialog>;
}

function Inner({ icon: Icon, tone, label }: { icon: LucideIcon; tone: number; label: string }) {
  return <>
    <span className={rows.tile} data-tone={tone}><Icon size={18} strokeWidth={1.8} aria-hidden="true" /></span>
    <span className={styles.rowLabel}>{label}</span>
    <ChevronRight size={17} aria-hidden="true" className={styles.chevron} />
  </>;
}
