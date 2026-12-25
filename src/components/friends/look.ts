import { levelOf } from "@/lib/streak";
import { standing, type FriendView } from "@/store/friends";
import type { AppState, Day } from "@/store/model";

/** How a pair is drawn everywhere: name, days, flame colour and one line about today. */
export function lookOf(state: AppState, view: FriendView | undefined, today: Day, /** Who was asked by name, while they have not answered. */ asked?: { name: string }) {
  const { mine, theirs, both, waiting } = standing(state, view, today);
  const name = view?.friend?.name ?? asked?.name ?? "Lời mời";
  const broken = !!view && view.day === today && view.streak === 0 && view.rescue > 0;
  const days = broken ? view.rescue : view?.streak ?? 0;
  const late = !both && !!view && view.day === today && view.late;
  return {
    mine, theirs, both, waiting, name, days, broken,
    level: broken || late ? 0 : levelOf(days),
    line: waiting ? asked ? "Chưa follow lại" : "Chưa ai nhận lời mời" : broken ? "Hôm qua lỡ một ngày" : both ? "Cả hai xong hôm nay" : theirs ? `${name} đang chờ bạn` : late && days > 0 ? "Sắp mất chuỗi" : `${name} chưa làm`,
  };
}
