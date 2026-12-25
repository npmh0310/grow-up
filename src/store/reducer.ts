import { focusCount, isHabitDue, MAX_FOCUS, type AppState, type Day, type Friend } from "./model";
import { withoutSample } from "./seed";

type Lists = Pick<AppState, "goals" | "milestones" | "metricLogs" | "tasks" | "habits" | "life" | "reviews" | "lines" | "letters" | "friends">;
export type ListName = keyof Lists;
type Put = { [K in ListName]: { type: "put"; list: K; item: Lists[K][number] } }[ListName];

export type Action =
  | { type: "load"; state: AppState }
  /** Drops the sample too: its habits must never reach a friend. */
  | { type: "befriend"; friend: Friend }
  | { type: "clearFriends" }
  /** Adds the item, or replaces the one with the same id in place. */
  | Put
  /** Removes the item and unlinks what pointed at it (docs/data-and-rules.md §6). */
  | { type: "remove"; list: ListName; id: string }
  | { type: "toggleTask"; id: string; today: Day }
  | { type: "toggleFocus"; id: string; today: Day }
  | { type: "planTask"; id: string; day?: Day }
  | { type: "toggleHabit"; id: string; day: Day; today: Day }
  | { type: "toggleMilestone"; id: string; today: Day }
  | { type: "moveMilestone"; id: string; by: 1 | -1 }
  | { type: "setPriority"; goalId: string }
  | { type: "quiet"; today: Day }
  | { type: "setBirth"; birth: Day; lifeYears: number };

const edit = <T extends { id: string }>(list: T[], id: string, change: (item: T) => T) => list.map((item) => (item.id === id ? change(item) : item));

/** Returns the same state object when an action is rejected (4th focus task, future habit day, unknown id). */
export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "quiet":
      return { ...state, quietSince: action.today };
    case "setBirth":
      return { ...state, birth: action.birth, lifeYears: action.lifeYears };
    case "load":
      return action.state;
    case "befriend": {
      const own = withoutSample(state);
      return { ...own, friends: [...own.friends, action.friend] };
    }
    case "clearFriends":
      return { ...state, friends: [] };
    case "put": {
      const list = state[action.list] as { id: string }[];
      const next = list.some((entry) => entry.id === action.item.id) ? edit(list, action.item.id, () => action.item) : [...list, action.item];
      return { ...state, [action.list]: next };
    }
    case "remove": {
      const { list, id } = action;
      if (!state[list].some((entry) => entry.id === id)) return state;
      const next: AppState = { ...state, [list]: (state[list] as { id: string }[]).filter((entry) => entry.id !== id) };
      if (list === "goals") {
        const gone = new Set(state.milestones.filter((entry) => entry.goalId === id).map((entry) => entry.id));
        next.milestones = state.milestones.filter((entry) => entry.goalId !== id);
        next.metricLogs = state.metricLogs.filter((entry) => entry.goalId !== id);
        next.tasks = state.tasks.map((task) => (task.goalId === id || gone.has(task.milestoneId ?? "") ? { ...task, goalId: undefined, milestoneId: undefined } : task));
        next.habits = state.habits.map((habit) => (habit.goalId === id ? { ...habit, goalId: undefined } : habit));
        if (state.priorityGoalId === id) next.priorityGoalId = undefined;
      }
      if (list === "milestones") next.tasks = state.tasks.map((task) => (task.milestoneId === id ? { ...task, milestoneId: undefined } : task));
      if (list === "life") next.goals = state.goals.map((goal) => (goal.lifeId === id ? { ...goal, lifeId: undefined } : goal));
      return next;
    }
    case "toggleTask":
      return { ...state, tasks: edit(state.tasks, action.id, (task) => ({ ...task, doneAt: task.doneAt ? undefined : action.today })) };
    case "toggleFocus": {
      const task = state.tasks.find((entry) => entry.id === action.id);
      if (!task || (!task.focus && focusCount(state, action.today) >= MAX_FOCUS)) return state;
      // Focus is about today, so choosing it also plans the task for today.
      return { ...state, tasks: edit(state.tasks, action.id, (entry) => (entry.focus ? { ...entry, focus: false } : { ...entry, focus: true, day: action.today })) };
    }
    case "planTask":
      return { ...state, tasks: edit(state.tasks, action.id, (task) => ({ ...task, day: action.day, focus: task.focus && task.day === action.day })) };
    case "toggleHabit": {
      const habit = state.habits.find((entry) => entry.id === action.id);
      if (!habit || action.day > action.today || (!habit.log.includes(action.day) && !isHabitDue(habit, action.day))) return state;
      return { ...state, habits: edit(state.habits, action.id, (entry) => ({
        ...entry,
        since: action.day < entry.since ? action.day : entry.since,
        log: entry.log.includes(action.day) ? entry.log.filter((day) => day !== action.day) : [...entry.log, action.day],
      })) };
    }
    case "toggleMilestone":
      return { ...state, milestones: edit(state.milestones, action.id, (entry) => ({ ...entry, doneAt: entry.doneAt ? undefined : action.today })) };
    case "moveMilestone": {
      const from = state.milestones.findIndex((entry) => entry.id === action.id);
      if (from < 0) return state;
      let to = from + action.by;
      while (state.milestones[to] && state.milestones[to].goalId !== state.milestones[from].goalId) to += action.by;
      if (!state.milestones[to]) return state;
      const milestones = [...state.milestones];
      [milestones[from], milestones[to]] = [milestones[to], milestones[from]];
      return { ...state, milestones };
    }
    case "setPriority":
      return { ...state, priorityGoalId: action.goalId };
  }
}
