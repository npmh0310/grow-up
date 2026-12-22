import { MAX_FOCUS, type TodayHabit, type TodayTask } from "@/fixtures/today";

export type Destination = "focus" | "today";

export type TaskAction =
  | { type: "reset"; tasks: TodayTask[] }
  | { type: "toggleDone"; id: string }
  | { type: "toggleFocus"; id: string }
  | { type: "add"; id: string; title: string; destination: Destination };

/** Returns the same state object when an action is rejected (e.g. a 4th focus task). */
export function taskReducer(tasks: TodayTask[], action: TaskAction): TodayTask[] {
  const focusCount = tasks.filter((t) => t.focus).length;
  switch (action.type) {
    case "reset":
      return action.tasks;
    case "toggleDone":
      return tasks.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t));
    case "toggleFocus": {
      const target = tasks.find((t) => t.id === action.id);
      if (!target || (!target.focus && focusCount >= MAX_FOCUS)) return tasks;
      return tasks.map((t) => (t.id === action.id ? { ...t, focus: !t.focus } : t));
    }
    case "add": {
      if (action.destination === "focus" && focusCount >= MAX_FOCUS) return tasks;
      return [...tasks, { id: action.id, title: action.title, done: false, focus: action.destination === "focus" }];
    }
  }
}

export function validateTitle(raw: string): string | null {
  const title = raw.trim();
  if (!title) return "Nhập tên công việc.";
  if (title.length < 2) return "Tên công việc cần ít nhất 2 ký tự.";
  if (title.length > 120) return "Tên công việc tối đa 120 ký tự.";
  return null;
}

export function summarize(tasks: TodayTask[], habits: TodayHabit[]) {
  const done = tasks.filter((t) => t.done).length;
  const focus = tasks.filter((t) => t.focus);
  return {
    total: tasks.length,
    done,
    percent: tasks.length ? Math.round((done / tasks.length) * 100) : 0,
    focusCount: focus.length,
    focusDone: focus.filter((t) => t.done).length,
    habitsRecorded: habits.filter((h) => h.recorded).length,
  };
}
