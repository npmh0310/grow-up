"use client";

import { ChevronRight, RefreshCw, X } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { SyncDialog } from "@/components/layout/SyncDialog";
import { withoutSample } from "@/store/seed";
import { useNet, useStore } from "@/store/StoreProvider";
import styles from "./Home.module.css";

const ASKED = "growup:sync-asked";
const never = () => () => {};
const wasAsked = () => { try { return localStorage.getItem(ASKED) !== null; } catch { return true; } };

/** Asked once, and only when there are memories to lose with the phone. */
export function SyncInvite() {
  const { state, today } = useStore();
  const { sync } = useNet();
  const asked = useSyncExternalStore(never, wasAsked, () => true);
  const [closed, setClosed] = useState(false);
  // Stays while its dialog is open, which shows the new code.
  const [open, setOpen] = useState(false);
  const own = withoutSample(state);
  const worth = own.lines.length + own.letters.length > 0 || own.life.some((item) => item.doneAt);
  // One invitation at a time.
  const letterDue = own.letters.some((letter) => letter.opensOn <= today && !letter.openedAt);
  if (!open && (letterDue || asked || closed || sync.code || !worth)) return null;
  const close = () => {
    setClosed(true);
    try { localStorage.setItem(ASKED, "1"); } catch { /* asks again next time */ }
  };
  return <div className={styles.invite}>
    <SyncDialog onOpenChange={setOpen} trigger={<button type="button" className={styles.review}><RefreshCw size={17} aria-hidden="true" />Bật đồng bộ để giữ kỷ niệm<ChevronRight size={16} aria-hidden="true" /></button>} />
    <button type="button" className={styles.dismiss} aria-label="Không nhắc lại" onClick={close}><X size={17} aria-hidden="true" /></button>
  </div>;
}
