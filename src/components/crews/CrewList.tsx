"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { Flame } from "@/components/friends/Flame";
import friends from "@/components/friends/Friends.module.css";
import { Button, Illustration, Runner } from "@/components/ui";
import rows from "@/components/ui/Rows.module.css";
import { useNet, useStore } from "@/store/StoreProvider";
import { CrewFace } from "./CrewFace";
import styles from "./Crews.module.css";
import { crewLook, noteLine } from "./look";
import { NewCrew } from "./NewCrew";

export function CrewList() {
  const { today } = useStore();
  const { crews: { view, problem } } = useNet();
  if (!view) return problem ? <p className={rows.muted}>{problem}</p> : <Runner />;
  return <div className={friends.page}>
    {view.crews.length > 0 ? <ul role="list" className={friends.list}>{view.crews.map((crew) => {
      const { level, line } = crewLook(crew, view.day, today);
      return <li key={crew.id}><Link href={`/ban-be/nhom/${crew.id}`} className={rows.open}>
        <CrewFace crew={crew} size={44} />
        <span className={rows.rowText}>
          <span className={friends.name}><span>{crew.name}</span><Flame level={level} size={16} /><b data-level={level}>{crew.streak}<span className="visually-hidden"> ngày liền</span></b></span>
          <span className={`${rows.muted} ${styles.last}`} data-unread={crew.unread > 0 || undefined}>{crew.last ? noteLine(crew.last) : line}</span>
        </span>
        {crew.unread > 0 && <span className={styles.unread}>{crew.unread}<span className="visually-hidden"> tin mới</span></span>}
      </Link></li>;
    })}</ul> : <div className={friends.none}><Illustration name="daily" size={112} /><p className={rows.muted}>Mỗi người một việc, cả nhóm xong thì thêm một ngày.</p></div>}
    <NewCrew trigger={<Button variant={view.crews.length ? "secondary" : "primary"} fullWidth><Plus size={18} aria-hidden="true" />Nhóm mới</Button>} />
  </div>;
}
