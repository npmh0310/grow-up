"use client";

import { Heart, ImageOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { formatDay, type Day } from "@/store/model";
import { vietnamDate } from "@/lib/dates";
import { levelOf, LEVELS } from "@/lib/streak";
import { likePost, openPicture, removePost, type Post } from "@/store/posts";
import { useNet, useStore } from "@/store/StoreProvider";
import { Face } from "./Face";
import { Flame } from "./Flame";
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
        <button type="button" onClick={() => setOpen(post.id)} aria-label={`Xem ảnh của ${post.mine ? "bạn" : post.name}: ${post.title}`}><Picture id={post.id} alt="" /><span>{post.title}</span></button>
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
    <Picture id={post.id} alt={`Ảnh của ${post.mine ? "bạn" : post.name}`} />
    {post.words && <p>{post.words}</p>}
    <div><Like post={post} />{post.mine && <Button size="sm" variant="ghost" loading={busy} onClick={() => void remove()}>Xóa ảnh</Button>}</div>
  </div>;
}

function Like({ post }: { post: Post }) {
  const { fail } = useStore();
  const { sync } = useNet();
  return <button type="button" className={styles.like} aria-pressed={post.liked} aria-label={`Thả tim, ${post.likes} tim`} onClick={() => void likePost(sync.code!, post.id, !post.liked).then((problem) => { if (problem) fail(problem); })}>
    <Heart size={17} strokeWidth={2} aria-hidden="true" />{post.likes > 0 && post.likes}
  </button>;
}

/** Asked for when it comes near the screen. */
function Picture({ id, alt }: { id: string; alt: string }) {
  const { sync } = useNet();
  const [url, setUrl] = useState<string | null>();
  const box = useRef<HTMLSpanElement>(null);
  const code = sync.code;
  useEffect(() => {
    let gone = false;
    const load = () => { if (code) void openPicture(code, id).then((found) => { if (!gone) setUrl(found); }); };
    const watch = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { watch!.disconnect(); load(); } }, { rootMargin: "300px" });
    if (watch) watch.observe(box.current!); else load();
    return () => { gone = true; watch?.disconnect(); };
  }, [code, id]);
  return <span ref={box} className={styles.picture}>
    {/* eslint-disable-next-line @next/next/no-img-element -- a local blob */}
    {url ? <img src={url} alt={alt} /> : url === null && <ImageOff size={20} strokeWidth={1.6} role="img" aria-label="Chưa tải được ảnh" />}
  </span>;
}
