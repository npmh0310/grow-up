"use client";

import { Heart } from "lucide-react";
import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { formatDay, type Day } from "@/store/model";
import { vietnamDate } from "@/lib/dates";
import { levelOf, LEVELS } from "@/lib/streak";
import { likePost, photoPath, removePost, reportPost, type Post } from "@/store/posts";
import { useNet, useStore } from "@/store/StoreProvider";
import { Face } from "./Face";
import { Flame } from "./Flame";
import { Picture } from "./Picture";
import { Report } from "./Report";
import styles from "./News.module.css";

const clock = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit" });
export const dayOf = (post: Post): Day => vietnamDate(new Date(post.at));

/** Photos two in a row, a new flame as one line between them. */
export function Album({ posts }: { posts: Post[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const picked = posts.find((post) => post.id === open);
  return <>
    <ul role="list" className={styles.album}>{posts.map((post) => post.streak !== null
      ? <li key={post.id} className={styles.flame}><Flame level={levelOf(post.streak)} size={18} still /><span><b>{post.mine ? "Bạn" : post.name}</b> lên {LEVELS[levelOf(post.streak) - 1].name.toLowerCase()}, {post.streak} ngày</span><Like post={post} /></li>
      : <li key={post.id} className={styles.tile}>
        <button type="button" onClick={() => setOpen(post.id)} aria-label={`Xem ảnh của ${post.mine ? "bạn" : post.name}: ${post.title}`}><Picture path={photoPath(post)} alt="" /><span>{post.title}</span></button>
        <Face name={post.mine ? undefined : post.name} size={26} />
        <Like post={post} />
      </li>)}</ul>
    <Dialog open={!!picked} onOpenChange={() => setOpen(null)} title={picked?.title ?? ""} description={picked && `${picked.mine ? "Bạn" : picked.name}, ${clock.format(new Date(picked.at))} ngày ${formatDay(dayOf(picked), { day: "numeric", month: "numeric" })}`}>
      {picked && <Open post={picked} close={() => setOpen(null)} />}
    </Dialog>
  </>;
}

function Open({ post, close }: { post: Post; close: () => void }) {
  const { notify, fail } = useStore();
  const { sync } = useNet();
  const [busy, setBusy] = useState(false);
  const remove = async () => {
    setBusy(true);
    const problem = await removePost(sync.code!, post.id);
    setBusy(false);
    if (problem) return fail(problem);
    close();
    notify("Đã xóa ảnh.");
  };
  return <div className={styles.open}>
    <Picture path={photoPath(post)} alt={`Ảnh của ${post.mine ? "bạn" : post.name}`} />
    {post.words && <p>{post.words}</p>}
    <div><Like post={post} />{post.mine ? <Button size="sm" variant="ghost" loading={busy} onClick={() => void remove()}>Xóa ảnh</Button>
      : <Report title="Báo xấu tin này" send={(code, reason) => reportPost(code, post.id, reason)} done={close} trigger={<Button size="sm" variant="ghost">Báo xấu</Button>} />}</div>
  </div>;
}

function Like({ post }: { post: Post }) {
  const { fail } = useStore();
  const { sync } = useNet();
  return <button type="button" className={styles.like} aria-pressed={post.liked} aria-label={`Thả tim, ${post.likes} tim`} onClick={() => void likePost(sync.code!, post.id, !post.liked).then((problem) => { if (problem) fail(problem); })}>
    <Heart size={17} strokeWidth={2} aria-hidden="true" />{post.likes > 0 && post.likes}
  </button>;
}
