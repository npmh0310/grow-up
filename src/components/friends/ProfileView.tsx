"use client";

import { AtSign, LogIn, Pencil, Send } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, buttonClassName } from "@/components/ui";
import rows from "@/components/ui/Rows.module.css";
import { LEVELS, levelOf } from "@/lib/streak";
import { findLink, myName } from "@/store/invite";
import { useNet, useStore } from "@/store/StoreProvider";
import { usePosts } from "@/store/posts";
import { Album } from "./Album";
import { Face } from "./Face";
import { Flame } from "./Flame";
import { ProfileDialog } from "./ProfileDialog";
import styles from "./Friends.module.css";

/** The user's own page. Only the name and @handle can be seen by others; the figures stay here. */
export function ProfileView() {
  const { state, canSignIn, notify, fail } = useStore();
  const { sync, friends, people: { known } } = useNet();
  const me = known?.me;
  const views = state.friends.flatMap((friend) => friends.views[friend.id] ?? []);
  const streak = Math.max(0, ...views.map((view) => view.streak));
  const level = levelOf(streak);
  const mutual = views.filter((view) => view.friend).length;
  const mine = usePosts(me ? sync.code : null)?.filter((post) => post.mine && post.photo) ?? [];

  const share = async () => {
    const text = `Follow mình trên Grow Up nhé, tên mình là @${me!.handle}.`, url = findLink(me!.handle);
    try {
      if (navigator.share) await navigator.share({ text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); notify("Đã chép, bạn dán vào tin nhắn nhé."); }
    } catch (problem) {
      if ((problem as Error).name !== "AbortError") fail("Máy không cho gửi, bạn đọc tên riêng cho bạn bè nhé.");
    }
  };
  return <div>
    <PageHeader title={<span className={styles.me}><Face name={me?.name} size={56} /><span>{me?.name || myName(state) || "Hồ sơ của bạn"}{me && <small>@{me.handle}</small>}</span></span>}>
      <dl className={styles.figures}>
        <div><dt>đang follow</dt><dd>{mutual + (known?.asked.length ?? 0)}</dd></div>
        <div><dt>follower</dt><dd>{mutual + (known?.asks.length ?? 0)}</dd></div>
        <div><dt>ngày chuỗi</dt><dd>{streak}</dd></div>
        <div><dt>điều đã làm</dt><dd>{state.life.filter((item) => item.doneAt).length}</dd></div>
      </dl>
    </PageHeader>
    <div className={styles.pair}>
      <section aria-labelledby="flames">
        <div className={rows.sectionHead}><h2 id="flames" className={rows.heading}>Lửa của bạn</h2></div>
        <ol role="list" className={styles.flames}>{LEVELS.map((entry, i) => <li key={entry.from} data-on={i < level || undefined}>
          <Flame level={i < level ? i + 1 : 0} size={34} still={i + 1 !== level} />
          <b>{entry.name.replace("Lửa ", "")}</b><span>{entry.from} ngày</span>{i < level && <span className="visually-hidden">đã có</span>}
        </li>)}</ol>
      </section>
      {me ? <div className={styles.pairButtons}>
          <Button onClick={() => void share()}><Send size={18} aria-hidden="true" />Chia sẻ hồ sơ</Button>
          <ProfileDialog trigger={<Button variant="secondary"><Pencil size={17} aria-hidden="true" />Sửa</Button>} />
        </div>
        : canSignIn && (sync.account === null
          ? <Link href="/login" className={buttonClassName({ fullWidth: true })}><LogIn size={18} aria-hidden="true" />Đăng nhập để có tên riêng</Link>
          : known && <ProfileDialog trigger={<Button fullWidth><AtSign size={18} aria-hidden="true" />Tạo tên riêng</Button>} />)}
      {mine.length > 0 && <section aria-labelledby="mine"><div className={rows.sectionHead}><h2 id="mine" className={rows.heading}>Ảnh của bạn</h2><span className={rows.count}>{mine.length}</span></div><Album posts={mine} /></section>}
    </div>
  </div>;
}
