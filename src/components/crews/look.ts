import { levelOf } from "@/lib/streak";
import { allDone, type Crew, type Note } from "@/store/crews";
import type { Day } from "@/store/model";

/** How a group stands today, me first; an answer from an earlier day says nothing about this one. */
export function crewLook(crew: Crew, day: Day, today: Day) {
  const mates = crew.mates.map((mate) => day === today ? mate : { ...mate, rest: false, items: [], hearts: 0, liked: false }).sort((a, b) => Number(b.mine) - Number(a.mine));
  const me = mates[0], ready = mates.filter((mate) => mate.items.length), done = ready.filter(allDone).length, kept = crew.kept && day === today;
  return {
    mates, me, kept, level: levelOf(crew.streak),
    /** Still has to say what to do today. */
    choosing: !me.items.length && !me.rest,
    line: kept ? "Cả nhóm xong hôm nay" : ready.length > 1 && (me.items.length || me.rest) ? `${done}/${ready.length} người đã xong phần mình` : `${ready.length}/${mates.length} người sẵn sàng`,
  };
}
export const noteLine = ({ mine, name, kind, words, photo }: Omit<Note, "id" | "at">) =>
  `${mine ? "Bạn" : name}${kind === "done" ? ` xong hết ${words} việc` : words ? `: ${words}` : photo ? " gửi một ảnh" : ""}`;
