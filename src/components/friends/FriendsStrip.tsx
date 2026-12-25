"use client";

import { ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { useStore } from "@/store/StoreProvider";
import { Face } from "./Face";
import { Flame } from "./Flame";
import { InviteDialog } from "./InviteDialog";
import { lookOf } from "./look";
import styles from "./Friends.module.css";

/** Home: who the user keeps a streak with. One quiet line until there is someone. */
export function FriendsStrip() {
  const { state, today, friends } = useStore();
  const none = !state.friends.length;
  return <nav aria-label="Bạn bè"><ul role="list" className={styles.strip}>
    {state.friends.map((friend) => {
      const { name, days, level, both, waiting } = lookOf(state, friends.views[friend.id], today);
      return <li key={friend.id}><Link href={`/preview/friends/${friend.id}`} className={styles.person}>
        <span className={styles.ring} data-level={both ? level : undefined}><Face name={name} size={48} />{!waiting && <span className={styles.badge}><Flame level={level} size={15} /></span>}</span>
        <b>{name}</b><small>{waiting ? "Đang chờ" : `${days} ngày`}</small>
      </Link></li>;
    })}
    {/* The same place in the tree either way, so the open dialog outlives the first invitation. */}
    <li key="invite"><InviteDialog trigger={none
      ? <button type="button" className={styles.first}><Flame level={1} size={18} />Rủ bạn cùng giữ chuỗi<ChevronRight size={16} aria-hidden="true" /></button>
      : <button type="button" className={styles.person}><span className={styles.ring} data-add><Plus size={20} aria-hidden="true" /></span><b>Mời bạn</b></button>} /></li>
  </ul></nav>;
}
