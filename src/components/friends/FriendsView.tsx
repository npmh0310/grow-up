"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, Illustration } from "@/components/ui";
import rows from "@/components/ui/Rows.module.css";
import { useStore } from "@/store/StoreProvider";
import { Face } from "./Face";
import { Flame } from "./Flame";
import { FriendAction } from "./FriendAction";
import { InviteDialog } from "./InviteDialog";
import { JoinFriend } from "./JoinFriend";
import { lookOf } from "./look";
import styles from "./Friends.module.css";

/** Everyone the user keeps a streak with. */
export function FriendsView() {
  const { state, today, friends } = useStore();
  return <div>
    <PageHeader title="Bạn bè" description="Mỗi người một việc, cùng giữ lửa" />
    <section aria-labelledby="friends">
      <div className={rows.sectionHead}><h2 id="friends" className={rows.heading}>Giữ chuỗi cùng</h2><JoinFriend /></div>
      <ul role="list" className={styles.list}>{state.friends.map((friend) => {
        const { name, days, level, waiting, line } = lookOf(state, friends.views[friend.id], today);
        return <li key={friend.id}>
          <Link href={`/preview/friends/${friend.id}`} className={rows.open}>
            <Face name={name} size={44} />
            <span className={rows.rowText}><span className={styles.name}><span>{name}</span>{!waiting && <><Flame level={level} size={16} /><b data-level={level}>{days}<span className="visually-hidden"> ngày liền</span></b></>}</span><span className={rows.muted}>{line}</span></span>
          </Link>
          <FriendAction friend={friend} />
        </li>;
      })}</ul>
      {state.friends.length === 0 && <div className={styles.none}><Illustration name="daily" size={112} /><p className={rows.muted}>Rủ một người bạn, mỗi ngày hối nhau một chút.</p></div>}
      <InviteDialog trigger={<Button variant={state.friends.length ? "secondary" : "primary"} fullWidth><Plus size={18} aria-hidden="true" />Mời bạn</Button>} />
    </section>
  </div>;
}
