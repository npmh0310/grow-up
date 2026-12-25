"use client";

import { Check, Hand } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, buttonClassName, Dialog } from "@/components/ui";
import rows from "@/components/ui/Rows.module.css";
import { NUDGES } from "@/lib/streak";
import type { Friend } from "@/store/model";
import { useNet, useStore } from "@/store/StoreProvider";
import { InviteDialog } from "./InviteDialog";
import { lookOf } from "./look";
import { Unfollow } from "./Unfollow";
import styles from "./Friends.module.css";

/** The one thing worth doing with a friend right now, or nothing. */
export function FriendAction({ friend, wide }: { friend: Friend; /** Full width with the name, on the friend's own page. */ wide?: boolean }) {
  const { state, today, notify, fail } = useStore();
  const { friends, people } = useNet();
  const [busy, setBusy] = useState(false);
  const view = friends.views[friend.id];
  const asked = people.known?.asked.find((ask) => ask.code === friend.code);
  const { name, theirs, both, waiting, broken, days } = lookOf(state, view, today, asked);
  const size = wide ? "md" : "sm";
  // Asked by name: they see it in the app, so there is no link to send.
  if (waiting && asked) return wide ? null : <Unfollow friend={friend} name={name} days={0} trigger={<Button size="sm" variant="secondary">Đang follow</Button>} />;
  if (waiting) return view ? <InviteDialog friend={friend} trigger={<Button size={size} fullWidth={wide} variant={wide ? "highlight" : "soft"}>{wide ? "Gửi lại lời mời" : "Gửi lại"}</Button>} /> : null;
  if (broken) {
    const rescue = async () => {
      setBusy(true);
      const problem = await friends.rescue(friend);
      setBusy(false);
      if (problem) fail(problem); else notify(`Đã cứu chuỗi ${days} ngày với ${name}.`);
    };
    return <Button size={size} fullWidth={wide} variant="highlight" loading={busy} onClick={() => void rescue()}>{wide ? `Cứu chuỗi (còn ${view!.savesLeft} lần tháng này)` : "Cứu"}</Button>;
  }
  if (both) return wide ? null : <span className={styles.ok} title="Cả hai xong hôm nay"><Check size={17} strokeWidth={2.6} aria-hidden="true" /></span>;
  if (theirs) return <Link href="/hom-nay" className={buttonClassName({ size, variant: "highlight", fullWidth: wide })}>{wide ? "Tới lượt bạn, làm thôi" : "Làm"}</Link>;
  return <NudgeDialog nudge={(words) => friends.nudge(friend, words)} name={name} left={view!.day === today ? view!.nudgesLeft : 1} wide={wide} />;
}

export function NudgeDialog({ nudge, name, left, wide }: { nudge: (words: number) => Promise<string | null>; name: string; left: number; wide?: boolean }) {
  const { notify, fail } = useStore();
  const [open, setOpen] = useState(false);
  const [words, setWords] = useState(0);
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    const problem = await nudge(words);
    setBusy(false);
    if (problem) return fail(problem);
    setOpen(false);
    notify(`Đã hối ${name}.`);
  };
  if (left < 1) return <span className={rows.muted}>Đã hối đủ hôm nay</span>;
  return <Dialog open={open} onOpenChange={setOpen} title={`Hối ${name}`} description={`${name} thấy khi mở app. Hôm nay còn hối được ${left} lần.`}
    trigger={<Button size={wide ? "md" : "sm"} fullWidth={wide} variant={wide ? "highlight" : "soft"}><Hand size={wide ? 18 : 15} aria-hidden="true" />{wide ? `Hối ${name}` : "Hối"}</Button>}>
    <div className={styles.words} role="group" aria-label="Chọn một câu">{NUDGES.map((text, i) => <button key={text} type="button" aria-pressed={i === words} onClick={() => setWords(i)}>{text}</button>)}</div>
    <Button fullWidth loading={busy} onClick={() => void send()}>Gửi</Button>
  </Dialog>;
}
