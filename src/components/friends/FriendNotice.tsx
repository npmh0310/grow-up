"use client";

import { useEffect, useRef } from "react";
import { LEVELS, levelOf } from "@/lib/streak";
import type { Notice } from "@/store/friends";
import { Face } from "./Face";
import { Flame } from "./Flame";
import styles from "./Friends.module.css";

/** Drops in over any page: a day two people or a group kept, or a nudge. Leaves by itself; swipe up to close sooner. */
export function FriendNotice({ notice, onClose, className }: { notice: Notice; onClose: () => void; className: string }) {
  const from = useRef<number | null>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => { const timer = setTimeout(() => close.current(), 4500); return () => clearTimeout(timer); }, []);
  const level = notice.kind === "streak" ? levelOf(notice.streak) : 0;
  return <div className={className}
    onPointerDown={(event) => { from.current = event.clientY; }}
    onPointerMove={(event) => { if (from.current !== null && from.current - event.clientY > 16) { from.current = null; onClose(); } }}
    onPointerUp={() => { from.current = null; }}>
    {notice.kind === "streak"
      ? <>
          <span className={styles.pop} data-up={notice.levelUp || undefined}>{notice.levelUp && <Flame level={level - 1} size={38} />}<Flame level={level} size={38} /></span>
          <p>{notice.levelUp ? `Lên ${LEVELS[level - 1].name.toLowerCase()}` : notice.streak > 1 ? "Giữ được chuỗi" : "Nhóm được lửa"}<small className={styles.small}>{notice.group ? `${notice.name}: ai cũng xong phần mình` : `Bạn và ${notice.name} đều xong`}</small></p>
          <b className={styles.big} data-level={level}>{notice.streak}<span className="visually-hidden"> ngày liền</span></b>
        </>
      : <><Face name={notice.name} size={40} /><p>{notice.name} hối bạn<small className={styles.small}>{notice.text}</small></p></>}
  </div>;
}
