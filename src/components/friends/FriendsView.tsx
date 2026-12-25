"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, Illustration } from "@/components/ui";
import rows from "@/components/ui/Rows.module.css";
import { CrewList } from "@/components/crews/CrewList";
import { useNet, useStore } from "@/store/StoreProvider";
import { Face } from "./Face";
import { Flame } from "./Flame";
import { FindFriends } from "./FindFriends";
import { FriendAction } from "./FriendAction";
import { InviteDialog } from "./InviteDialog";
import { JoinFriend } from "./JoinFriend";
import { lookOf } from "./look";
import { News } from "./News";
import styles from "./Friends.module.css";

/** What friends finished, everyone the user keeps a streak with, and their groups. Without a name to be found by there is only the second. */
export function FriendsView({ start = null }: { start?: "crews" | null }) {
  const { state } = useStore();
  const { people: { known }, crews: { view } } = useNet();
  const unread = view?.crews.reduce((sum, crew) => sum + crew.unread, 0) ?? 0;
  const [tab, setTab] = useState<"news" | "people" | "crews" | null>(() => location.hash ? "people" : start);
  // Chosen once: a first follow must not take the page away. Someone waiting for an answer comes first.
  if (!tab && known?.me) setTab(known.asks.length || !state.friends.length ? "people" : "news");
  useEffect(() => {
    const linked = () => { if (location.hash) setTab("people"); };
    window.addEventListener("hashchange", linked);
    return () => window.removeEventListener("hashchange", linked);
  }, []);
  const on = known?.me ? tab : "people";
  return <div>
    <PageHeader title="Bạn bè" description={!known?.me && "Mỗi người một việc, cùng giữ lửa"}>
      {known?.me && <div className={styles.tabs} role="group" aria-label="Xem">
        <button type="button" aria-pressed={on === "news"} onClick={() => setTab("news")}>Tin</button>
        <button type="button" aria-pressed={on === "people"} onClick={() => setTab("people")}>Mọi người{known.asks.length > 0 && <i>{known.asks.length}<span className="visually-hidden"> người follow bạn</span></i>}</button>
        <button type="button" aria-pressed={on === "crews"} onClick={() => setTab("crews")}>Nhóm{unread > 0 && <i>{unread}<span className="visually-hidden"> tin mới</span></i>}</button>
      </div>}
    </PageHeader>
    {on === "news" ? <News /> : on === "crews" ? <CrewList /> : <People />}
  </div>;
}

function People() {
  const { state, today } = useStore();
  const { friends, people } = useNet();
  return <div className={styles.page}><FindFriends />
    <section aria-labelledby="friends">
      <div className={rows.sectionHead}><h2 id="friends" className={rows.heading}>Giữ chuỗi cùng</h2><JoinFriend /></div>
      <ul role="list" className={styles.list}>{state.friends.map((friend) => {
        const { name, days, level, waiting, line } = lookOf(state, friends.views[friend.id], today, people.known?.asked.find((ask) => ask.code === friend.code));
        return <li key={friend.id}>
          <Link href={`/ban-be/${friend.id}`} className={rows.open}>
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
