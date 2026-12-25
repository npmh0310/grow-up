"use client";

import { Camera } from "lucide-react";
import { Button, Illustration, Runner } from "@/components/ui";
import rows from "@/components/ui/Rows.module.css";
import { doneOn, relativeDay } from "@/store/model";
import { usePosts } from "@/store/posts";
import { useNet, useStore } from "@/store/StoreProvider";
import { Album, dayOf } from "./Album";
import styles from "./News.module.css";
import { usePhotoPicker } from "./usePhotoPicker";

/** What friends finished lately, day by day. */
export function News() {
  const { state, today, notify } = useStore();
  const { sync } = useNet();
  const posts = usePosts(sync.code);
  const { pick, input } = usePhotoPicker();
  if (!posts) return <Runner />;
  const days = [...new Set(posts.map(dayOf))];
  const camera = <Button size="sm" variant="soft" onClick={() => doneOn(state, today).length ? pick() : notify("Xong một việc hôm nay rồi khoe nhé.")}><Camera size={16} aria-hidden="true" />Khoe ảnh</Button>;
  return <div>{input}
    {days.map((day, i) => <section key={day} aria-label={relativeDay(day, today)}>
      <div className={rows.sectionHead}><h2 className={rows.heading}>{relativeDay(day, today)}</h2>{i === 0 && <span className={styles.camera}>{camera}</span>}</div>
      <Album posts={posts.filter((post) => dayOf(post) === day)} />
    </section>)}
    {!posts.length && <div className={styles.empty}><Illustration name="daily" size={104} /><p>Xong việc gì vui, chụp một tấm cho bạn bè xem.</p>{camera}</div>}
  </div>;
}
