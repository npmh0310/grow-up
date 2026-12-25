"use client";

import { Camera, Heart, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Face } from "@/components/friends/Face";
import { NudgeDialog } from "@/components/friends/FriendAction";
import news from "@/components/friends/News.module.css";
import { usePhotoPicker } from "@/components/friends/usePhotoPicker";
import { Button, IconButton } from "@/components/ui";
import { toBase64 } from "@/lib/photo";
import { allDone, type Crew, type Mate } from "@/store/crews";
import { newId } from "@/store/model";
import { useNet, useStore } from "@/store/StoreProvider";
import styles from "./Crews.module.css";
import type { crewLook } from "./look";

/** Everyone with how far they are: cheer who is done, nudge who is not. */
export function CrewToday({ crew, look, add, chat }: { crew: Crew; look: ReturnType<typeof crewLook>; add: () => void; chat: () => void }) {
  const { fail } = useStore();
  const { crews } = useNet();
  const { me } = look;
  const share = async (photo: Blob) => {
    const problem = await crews.send({ crew: crew.id, say: { id: newId(), words: me.items.findLast((item) => item.done)?.title ?? "", photo: await toBase64(photo) } });
    if (problem) fail(problem); else chat();
  };
  const { pick, input } = usePhotoPicker((photo) => void share(photo));
  return <section aria-label="Hôm nay của cả nhóm">{input}
    <ul role="list" className={styles.mates}>{look.mates.map((mate) => <li key={mate.key}>
      <Face name={mate.mine ? undefined : mate.name} size={42} />
      <Progress mate={mate} />
      {mate.mine
        ? <>{mate.hearts > 0 && <span className={styles.hearts}><Heart size={17} aria-hidden="true" />{mate.hearts}<span className="visually-hidden"> tim</span></span>}{mate.items.some((item) => item.done) && <IconButton size="sm" variant="soft" label="Chụp gửi nhóm" icon={<Camera size={17} />} onClick={() => pick()} />}</>
        : allDone(mate) ? <Cheer crew={crew} mate={mate} />
        : !mate.rest && <NudgeDialog name={mate.name} left={mate.nudgesLeft} nudge={(words) => crews.send({ crew: crew.id, nudge: mate.key, words })} />}
    </li>)}</ul>
    {(me.rest || !allDone(me) || !look.kept) && <Button size="sm" variant="ghost" className={styles.plain} onClick={add}><Plus size={16} aria-hidden="true" />{me.rest ? "Vẫn làm hôm nay" : "Thêm việc của bạn"}</Button>}
  </section>;
}

function Progress({ mate }: { mate: Mate }) {
  const { items, rest, mine, name } = mate, over = items.filter((item) => item.done).length, left = items.filter((item) => !item.done);
  const pieces = items.length <= 10 ? items.map((_, i) => i < over ? 100 : 0) : [over / items.length * 100];
  const inside = <>
    <span className={styles.top}><b>{mine ? "Bạn" : name}</b>{items.length > 0 && <span>{over}/{items.length}</span>}</span>
    {items.length > 0 && <span className={styles.bar} aria-hidden="true">{pieces.map((full, i) => <i key={i} style={{ "--full": `${full}%` } as React.CSSProperties} />)}</span>}
    <span className={styles.left}>{rest ? "Nghỉ hôm nay" : !items.length ? "Chưa chọn việc" : left.length ? `Còn ${left.map((item) => item.title).join(", ")}` : "Xong hết phần mình"}</span>
  </>;
  // Ticking is done where the user's tasks are.
  return mine && left.length ? <Link href="/hom-nay" className={styles.progress}>{inside}</Link> : <div className={styles.progress}>{inside}</div>;
}

function Cheer({ crew, mate }: { crew: Crew; mate: Mate }) {
  const { fail } = useStore();
  const { crews } = useNet();
  // Shown at once; the answer has the real number.
  const [busy, setBusy] = useState(false);
  const liked = mate.liked !== busy, hearts = mate.hearts + (busy ? liked ? 1 : -1 : 0);
  const tap = async () => {
    if (busy) return;
    setBusy(true);
    const problem = await crews.send({ crew: crew.id, heart: mate.key, on: !mate.liked });
    setBusy(false);
    if (problem) fail(problem);
  };
  return <button type="button" className={news.like} aria-pressed={liked} aria-label={`Thả tim cho ${mate.name}, ${hearts} tim`} onClick={() => void tap()}><Heart size={19} strokeWidth={2} aria-hidden="true" />{hearts > 0 && hearts}</button>;
}
