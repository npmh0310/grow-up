"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, TextLink } from "@/components/ui";
import rows from "@/components/ui/Rows.module.css";
import { LEVELS, levelOf } from "@/lib/streak";
import { friendRow, type FriendView } from "@/store/friends";
import { shiftDay, weekdayName, weekdayOf } from "@/store/model";
import { useNet, useStore } from "@/store/StoreProvider";
import { Face } from "./Face";
import { Flame } from "./Flame";
import { FriendAction } from "./FriendAction";
import { lookOf } from "./look";
import { Unfollow } from "./Unfollow";
import styles from "./Friends.module.css";

/** The two side by side: streak, week, and what each is doing today. */
export function PairView({ id }: { id: string }) {
  const { state, today } = useStore();
  const { friends, people } = useNet();
  const router = useRouter();
  const friend = state.friends.find((entry) => entry.id === id);
  if (!friend) return <div><PageHeader title="Không tìm thấy người bạn này" description="Có thể bạn đã bỏ follow." /><TextLink href="/ban-be">Về Bạn bè</TextLink></div>;
  const view = friends.views[id];
  const asked = people.known?.asked.find((ask) => ask.code === friend.code);
  const { name, days, level, mine, theirs, waiting, line } = lookOf(state, view, today, asked);
  const next = LEVELS[levelOf(days)];
  const me = friendRow(state, friend.name, today);
  const week = Array.from({ length: 7 }, (_, i) => shiftDay(today, i - 6));
  return <div>
    <PageHeader title={waiting ? asked ? asked.name : "Đang chờ bạn" : `Bạn và ${name}`} description={asked && waiting ? `@${asked.handle}, chưa follow lại` : line}>
      {!waiting && <div className={styles.duo}>
        <Side done={mine}><Face size={58} /></Side>
        <div className={styles.score}><Flame level={level} size={62} /><p><b>{days}</b> ngày</p></div>
        <Side name={name} done={theirs}><Face name={name} size={58} /></Side>
      </div>}
    </PageHeader>
    <div className={styles.pair}>
      {!waiting && <>
        <ol role="list" className={styles.week} aria-label="Bảy ngày gần đây">{week.map((day) => {
          const kept = view!.week.includes(day);
          return <li key={day} data-today={day === today || undefined}><Flame level={kept ? Math.max(1, levelOf(days)) : 0} size={24} still /><span>{weekdayName(weekdayOf(day))}</span><span className="visually-hidden">{kept ? "cả hai xong" : "chưa đủ hai người"}</span></li>;
        })}</ol>
        {next && days > 0 && <p className={styles.next}>{next.from - days} ngày nữa lên {next.name.toLowerCase()}</p>}
        <div className={styles.lists}>
          <Doing title="Bạn" habits={me.habits} tasks={me.tasks} />
          <Doing title={name} habits={view!.friend!.habits.map((habit) => ({ ...habit, done: habit.done && view!.day === today }))} tasks={view!.day === today ? view!.friend!.tasks : { done: 0, total: 0 }} />
        </div>
      </>}
      <FriendAction friend={friend} wide />
      <Unfollow friend={friend} name={name} days={waiting ? 0 : days} done={() => router.push("/ban-be")} trigger={<Button variant="ghost">{waiting && !asked ? "Bỏ lời mời" : asked ? "Đang follow" : "Bỏ follow"}</Button>} />
    </div>
  </div>;
}

function Side({ name = "Bạn", done, children }: { name?: string; done: boolean; children: React.ReactNode }) {
  return <div className={styles.side}>{children}<b>{name}</b><small>{done ? <><Check size={13} strokeWidth={3} aria-hidden="true" />Đã làm</> : "Chưa làm"}</small></div>;
}

/** Habits by name; tasks only as a number, for both sides alike. */
function Doing({ title, habits, tasks }: { title: string } & Pick<NonNullable<FriendView["friend"]>, "habits" | "tasks">) {
  return <section aria-label={`Hôm nay của ${title}`}>
    <h2 className={rows.heading}>{title}</h2>
    <ul role="list">
      {habits.map((habit, i) => <li key={i} data-done={habit.done || undefined}><span className={rows.mark} data-done={habit.done || undefined}>{habit.done && <Check size={13} strokeWidth={3} aria-hidden="true" />}</span><span>{habit.title}{habit.done && <span className="visually-hidden"> (xong)</span>}</span></li>)}
      {tasks.total > 0 && <li className={rows.muted}>{tasks.done}/{tasks.total} việc riêng</li>}
      {habits.length + tasks.total === 0 && <li className={rows.muted}>Hôm nay chưa có gì</li>}
    </ul>
  </section>;
}
