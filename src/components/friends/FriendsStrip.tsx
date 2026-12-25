"use client";

import { ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { CrewFace } from "@/components/crews/CrewFace";
import { levelOf } from "@/lib/streak";
import { useNet, useStore } from "@/store/StoreProvider";
import { Face } from "./Face";
import { Flame } from "./Flame";
import { InviteDialog } from "./InviteDialog";
import { lookOf } from "./look";
import styles from "./Friends.module.css";

/** Home: who and which groups the user keeps a streak with. One quiet line until there is someone. */
export function FriendsStrip() {
  const { state, today } = useStore();
  const { friends, people, crews } = useNet();
  const groups = crews.view?.crews ?? [];
  const asks = people.known?.asks ?? [];
  const none = !state.friends.length && !groups.length;
  return <nav aria-label="Bạn bè"><ul role="list" className={styles.strip}>
    {asks.length > 0 && <li><Link href="/ban-be" className={styles.person}>
      <span className={styles.ring} data-level="1"><Face name={asks[0].name} size={48} /><span className={styles.badge} data-count>{asks.length}</span></span>
      <b>{asks[0].name}</b><small>follow bạn</small>
    </Link></li>}
    {state.friends.map((friend) => {
      const { name, days, level, both, waiting } = lookOf(state, friends.views[friend.id], today, people.known?.asked.find((ask) => ask.code === friend.code));
      return <li key={friend.id}><Link href={`/ban-be/${friend.id}`} className={styles.person}>
        <span className={styles.ring} data-level={both ? level : undefined}><Face name={name} size={48} />{!waiting && <span className={styles.badge}><Flame level={level} size={15} /></span>}</span>
        <b>{name}</b><small>{waiting ? "Chờ follow" : `${days} ngày`}</small>
      </Link></li>;
    })}
    {groups.map((crew) => <li key={crew.id}><Link href={`/ban-be/nhom/${crew.id}`} className={styles.person}>
      <span className={styles.ring} data-level={crew.kept && crews.view!.day === today ? levelOf(crew.streak) : undefined}><CrewFace crew={crew} size={48} /><span className={styles.badge}><Flame level={levelOf(crew.streak)} size={15} /></span></span>
      <b>{crew.name}</b><small>{crew.unread ? `${crew.unread} tin mới` : `${crew.streak} ngày`}</small>
    </Link></li>)}
    {/* The same place in the tree either way, so the open dialog outlives the first invitation. */}
    <li key="invite"><InviteDialog trigger={none
      ? <button type="button" className={styles.first}><Flame level={1} size={18} />Rủ bạn cùng giữ chuỗi<ChevronRight size={16} aria-hidden="true" /></button>
      : <button type="button" className={styles.person}><span className={styles.ring} data-add><Plus size={20} aria-hidden="true" /></span><b>Mời bạn</b></button>} /></li>
  </ul></nav>;
}
