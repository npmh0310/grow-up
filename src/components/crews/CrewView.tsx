"use client";

import { useEffect, useState } from "react";
import { Flame } from "@/components/friends/Flame";
import { PageHeader } from "@/components/layout/PageHeader";
import { Runner, TextLink } from "@/components/ui";
import rows from "@/components/ui/Rows.module.css";
import { useNet, useStore } from "@/store/StoreProvider";
import { CrewChat } from "./CrewChat";
import { CrewMenu } from "./CrewMenu";
import { CrewPick } from "./CrewPick";
import { CrewPool } from "./CrewPool";
import { CrewToday } from "./CrewToday";
import styles from "./Crews.module.css";
import { crewLook } from "./look";

/** One group: what each brought today, and their chat. */
export function CrewView({ id }: { id: string }) {
  const { today } = useStore();
  const { sync, crews: { view, problem, watch } } = useNet();
  const [tab, setTab] = useState<"today" | "chat">("today");
  const [adding, setAdding] = useState(false);
  useEffect(() => { watch(id); return () => watch(null); }, [id, watch]);
  const crew = view?.crews.find((entry) => entry.id === id);
  if (!crew) {
    if (!view && sync.account !== null && !problem) return <Runner />;
    return <div><PageHeader title="Không thấy nhóm này" description={view ? "Có thể bạn đã rời nhóm." : problem ?? "Bạn đăng nhập trước nhé."} /><TextLink href="/ban-be/nhom">Về Nhóm</TextLink></div>;
  }
  const look = crewLook(crew, view!.day, today);
  return <div className={styles.page}>
    <PageHeader title={crew.name} description={look.line} actions={<div className={styles.head}>
      <Flame level={look.level} size={26} /><b>{crew.streak}<span className="visually-hidden"> ngày liền</span></b><CrewMenu crew={crew} />
    </div>} />
    <div className={rows.segments} role="group" aria-label="Xem">
      <button type="button" className={rows.segment} aria-pressed={tab === "today"} onClick={() => setTab("today")}>Hôm nay</button>
      <button type="button" className={rows.segment} aria-pressed={tab === "chat"} onClick={() => setTab("chat")}>Chat{crew.unread > 0 && <span className={styles.unread}>{crew.unread}<span className="visually-hidden"> tin mới</span></span>}</button>
    </div>
    {tab === "chat" ? <CrewChat crew={crew} />
      : look.choosing || adding ? <CrewPick crew={crew} look={look} done={() => setAdding(false)} />
      : <><CrewToday crew={crew} look={look} add={() => setAdding(true)} chat={() => setTab("chat")} /><CrewPool crew={crew} /></>}
  </div>;
}
