"use client";

import { JoinInvite } from "@/components/invite/JoinInvite";
import { newSyncCode } from "@/lib/syncCode";
import { newId } from "@/store/model";
import { withoutSample } from "@/store/seed";
import { useStore } from "@/store/StoreProvider";
import { readShared, sendRow } from "@/store/together";
import styles from "./Goals.module.css";

/** Joins a friend's goal. */
export function JoinDialog() {
  const { state, act } = useStore();
  return <JoinInvite kind="moi" title="Vào mục tiêu của bạn bè" look={readShared}
    mine={(code) => { const goal = state.goals.find((entry) => entry.together?.code === code); return goal && `/nam-nay/${goal.id}`; }}
    show={({ goal, mates }) => ({
      title: goal.title, description: "Mọi người chỉ thấy tên bạn và tiến độ mục tiêu này.",
      before: <ul role="list" className={styles.inside} aria-label="Đang có">{mates.map((mate, i) => <li key={i}><span className={styles.face} data-tone={i % 3} aria-hidden="true">{[...mate.name][0]?.toUpperCase()}</span>{mate.name}</li>)}</ul>,
    })}
    join={async (code, found, name) => {
      const goal = { id: newId(), status: "active" as const, ...found.goal, together: { code, me: newSyncCode(), name } };
      const problem = await sendRow(state, goal);
      if (problem) return problem;
      // Someone invited has just met the app: the sample would look like the friend's own goals.
      const own = withoutSample(state);
      act({ type: "load", state: { ...own, goals: [...own.goals, goal] } }, { message: `Đã vào “${goal.title}”.` });
      return { page: `/nam-nay/${goal.id}` };
    }} />;
}
