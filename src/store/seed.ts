import { isHabitDue, shiftDay, type AppState, type Day, type Habit } from "./model";

export const emptyState = (): AppState => ({ version: 1, sample: false, goals: [], milestones: [], metricLogs: [], tasks: [], habits: [], life: [], reviews: [], lines: [], letters: [], friends: [] });

/** First-run sample so every screen has something to explain itself with. */
export function sampleState(today: Day): AppState {
  const ago = (days: number) => shiftDay(today, -days);
  const habit = (base: Omit<Habit, "log" | "since">, missed: number[]): Habit => {
    const full: Habit = { ...base, since: ago(27), log: [] };
    for (let i = 27; i > 0; i--) if (!missed.includes(i) && isHabitDue(full, ago(i))) full.log.push(ago(i));
    return full;
  };
  return {
    version: 1,
    sample: true,
    priorityGoalId: "g-run",
    goals: [
      { id: "g-run", title: "Chạy 10km không nghỉ", why: "Khỏe hơn để leo Fansipan cùng bạn bè.", year: Number(today.slice(0, 4)), status: "active", metric: { start: 0, target: 10, unit: "km" }, lifeId: "l-fansipan" },
      { id: "g-read", title: "Đọc xong 12 cuốn sách", why: "Mỗi tuần một chương dài, ghi lại điều tâm đắc.", year: Number(today.slice(0, 4)), status: "active", metric: { start: 0, target: 12, unit: "cuốn" } },
    ],
    milestones: [
      { id: "m-run-1", goalId: "g-run", title: "Chạy liên tục 3km", doneAt: ago(9) },
      { id: "m-run-2", goalId: "g-run", title: "Chạy liên tục 5km" },
      { id: "m-run-3", goalId: "g-run", title: "Chạy liên tục 8km" },
      { id: "m-run-4", goalId: "g-run", title: "Chạy đủ 10km" },
      { id: "m-read-1", goalId: "g-read", title: "Đọc xong cuốn đang dở" },
      { id: "m-read-2", goalId: "g-read", title: "Xong 6 cuốn" },
    ],
    metricLogs: [
      { id: "r1", goalId: "g-run", day: ago(16), value: 2 },
      { id: "r2", goalId: "g-run", day: ago(9), value: 3, note: "Pace 7:00/km" },
      { id: "r3", goalId: "g-read", day: ago(12), value: 3 },
    ],
    tasks: [
      { id: "t1", title: "Chạy chậm 4km", note: "Giữ nhịp còn nói chuyện được.", day: today, focus: true, goalId: "g-run", milestoneId: "m-run-2" },
      { id: "t2", title: "Viết ba ý chính của chương vừa đọc", day: today, focus: true, goalId: "g-read", milestoneId: "m-read-1" },
      { id: "t3", title: "Gọi điện hỏi thăm ba mẹ", day: today, focus: false },
      { id: "t4", title: "Chọn cuốn sách tiếp theo", day: ago(1), focus: false, goalId: "g-read" },
      { id: "t5", title: "Chạy thử 5km cuối tuần", day: shiftDay(today, 3), focus: false, goalId: "g-run", milestoneId: "m-run-2" },
      { id: "t6", title: "Mua giày chạy vừa chân", day: ago(4), doneAt: ago(4), focus: false, goalId: "g-run" },
    ],
    habits: [
      habit({ id: "h1", title: "Đi bộ 15 phút", icon: "🚶", goalId: "g-run" }, [5, 11, 12, 20]),
      habit({ id: "h2", title: "Viết nhật ký ngắn", icon: "✍️", weekdays: [1, 3, 5] }, [15, 16]),
      habit({ id: "h3", title: "Đọc sách 30 phút", icon: "📖", goalId: "g-read" }, [7, 14, 21, 22]),
    ],
    life: [
      { id: "l-fansipan", title: "Leo Fansipan bằng chân của mình", area: "Trải nghiệm" },
      { id: "l-aurora", title: "Ngắm cực quang một lần trong đời", area: "Trải nghiệm" },
      { id: "l-cook", title: "Nấu một bữa cơm trọn vẹn cho ba mẹ", area: "Mối quan hệ", doneAt: ago(20), memory: "Canh hơi mặn nhưng ba ăn hết hai bát." },
    ],
    reviews: [],
    lines: [],
    letters: [],
    friends: [],
  };
}

export const lists = ({ goals, milestones, metricLogs, tasks, habits, life, reviews, lines, letters, friends }: AppState) => ({ goals, milestones, metricLogs, tasks, habits, life, reviews, lines, letters, friends });
export type ListKey = keyof ReturnType<typeof lists>;
/** What the user made themselves. */
export function withoutSample(state: AppState): AppState {
  if (!state.sample) return state;
  const own: AppState = { ...state, sample: false };
  const sample = lists(sampleState("2026-01-01"));
  for (const key of Object.keys(sample) as ListKey[]) {
    const ids = new Set(sample[key].map((item) => item.id));
    Object.assign(own, { [key]: state[key].filter((item) => !ids.has(item.id)) });
  }
  if (!own.goals.some((goal) => goal.id === own.priorityGoalId)) delete own.priorityGoalId;
  return own;
}
