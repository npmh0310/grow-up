export interface TodayTask {
  id: string;
  title: string;
  note?: string;
  done: boolean;
  focus: boolean;
  goalId?: string;
}

export interface TodayGoal {
  id: string;
  title: string;
  description: string;
  result?: { value: number; target: number; unit: string };
  resultNote?: string;
}

export interface TodayHabit {
  id: string;
  title: string;
  schedule: string;
  /** Consecutive days recorded before today. */
  streakBefore: number;
  recorded: boolean;
  /** Omitted means every day; 0 is Sunday. */
  weekdays?: number[];
}

export const MAX_FOCUS = 3;

export const demoGoal: TodayGoal = {
  id: "g-read",
  title: "Đọc xong 12 cuốn sách trong năm",
  description: "Mỗi tuần một chương dài, ghi lại điều tâm đắc.",
  result: { value: 3, target: 12, unit: "cuốn" },
};

export const demoTasks: TodayTask[] = [
  { id: "t1", title: "Đọc 20 trang sách đang dở", note: "Dừng ở chương 4.", done: true, focus: true, goalId: "g-read" },
  { id: "t2", title: "Viết ba ý chính của chương vừa đọc", done: false, focus: true, goalId: "g-read" },
  { id: "t3", title: "Ghi lại quãng đường và pace buổi chạy", note: "Ghi kết quả thực tế sau buổi chạy. Đây là dữ liệu kế hoạch mẫu, chưa phải hướng dẫn tập cá nhân.", done: false, focus: false, goalId: "g-run" },
  { id: "t4", title: "Gọi điện hỏi thăm ba mẹ", done: false, focus: false },
  { id: "t5", title: "Chọn sách tiếp theo trong danh sách chờ", done: false, focus: false, goalId: "g-read" },
];

export const demoHabits: TodayHabit[] = [
  { id: "h1", title: "Đi bộ 15 phút", schedule: "Hằng ngày", streakBefore: 4, recorded: false },
  { id: "h2", title: "Viết nhật ký ngắn", schedule: "Thứ Hai · Thứ Tư · Thứ Sáu", streakBefore: 2, recorded: true, weekdays: [1, 3, 5] },
  { id: "h3", title: "Đọc sách 30 phút", schedule: "Hằng ngày", streakBefore: 6, recorded: false },
];

export function makeLongTasks(count = 40): TodayTask[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `long-${i + 1}`,
    title:
      i % 7 === 3
        ? `Việc số ${i + 1}: rà soát lại toàn bộ ghi chú của quý trước và gom những ý còn dang dở thành một danh sách ngắn`
        : `Việc số ${i + 1}`,
    done: i % 5 === 0,
    focus: false,
  }));
}

export const demoRunGoal: TodayGoal = {
  id: "g-run", title: "Chạy 10km pace 6 trong năm nay",
  description: "Xây nền tảng thể lực và ghi nhận kết quả thực tế.",
  resultNote: "Kết quả mẫu gần nhất: 3km · pace 7:00/km. Chưa đạt đích 10km pace 6.",
};
export const demoYearGoals = [demoRunGoal, demoGoal];

export const demoShortGoals = [
  { id: "short-run", goalId: "g-run", title: "Chạy liên tục 5km", value: 3, target: 5, unit: "km", nextTaskId: "t3" },
  { id: "short-read", goalId: "g-read", title: "Đọc xong cuốn sách đang dở", value: 120, target: 240, unit: "trang", nextTaskId: "t2" },
];

export function isHabitDue(habit: TodayHabit, day: string): boolean {
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
  return !habit.weekdays || habit.weekdays.includes(weekday);
}
