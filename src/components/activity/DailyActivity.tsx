"use client";

import { createContext, useContext, useEffect, useReducer, useRef, useState, type Dispatch, type ReactNode } from "react";
import { demoHabits, demoTasks, demoShortGoals, demoYearGoals, isHabitDue, type TodayHabit, type TodayTask } from "@/fixtures/today";
import { taskReducer, type TaskAction } from "@/components/tasks/todayState";
import { vietnamDate } from "@/lib/dates";
import { NewTaskSheet } from "@/components/tasks/NewTaskSheet";
import { TaskSheet } from "@/components/tasks/TaskSheet";
import { GoalSheet } from "@/components/planning/GoalSheet";
import { ResultSheet } from "./ResultEntry";

export interface Results {
  distance: number;
  pace: string;
  bestDistance: number;
  pages: number;
  finishedBook: boolean;
}

const DailyActivity = createContext<{
  day: string;
  tasks: TodayTask[];
  habits: TodayHabit[];
  dispatch: Dispatch<TaskAction>;
  toggleHabit: (id: string) => void;
  priority: string;
  setPriority: (id: string) => void;
  results: Results;
  saveResult: (result: Results) => void;
  resultNotice: string;
  recordGoal: string | null;
  setRecordGoal: (id: string | null) => void;
  toggleTask: (id: string) => void;
  shortGoals: typeof demoShortGoals;
  yearGoals: typeof demoYearGoals;
  addTaskOpen: boolean;
  setAddTaskOpen: (open: boolean) => void;
  /** Opens the task detail drawer; focus returns to `opener` (default: the focused element) on close. */
  openTask: (id: string, opener?: HTMLElement | null) => void;
  /** Opens the year-goal drawer, same focus contract as openTask. */
  openGoal: (id: string, opener?: HTMLElement | null) => void;
} | null>(null);

export function DailyActivityProvider({ initialDay, children }: { initialDay: string; children: ReactNode }) {
  const [priority, setPriority] = useState("g-run");
  const [resultNotice, setResultNotice] = useState("");
  const [results, setResults] = useState<Results>({ distance: 3, pace: "7:00", bestDistance: 3, pages: 120, finishedBook: false });
  const [recordGoal, setRecordState] = useState<string | null>(null);
  const resultOpener = useRef<HTMLElement | null>(null);
  const [day, setDay] = useState(initialDay);
  const [tasks, dispatch] = useReducer(taskReducer, demoTasks);
  const [habits, setHabits] = useState(demoHabits);
  const [addTaskOpen, setAddTaskOpen] = useState(false);
  const [taskId, setTaskId] = useState<string | null>(null);
  // Kept separate from taskId so the drawer keeps its title while the close animation runs.
  const [taskOpen, setTaskOpen] = useState(false);
  const taskOpener = useRef<HTMLElement | null>(null);
  const [goalId, setGoalId] = useState<string | null>(null);
  const [goalOpen, setGoalOpen] = useState(false);
  const goalOpener = useRef<HTMLElement | null>(null);
  const focused = () => document.activeElement instanceof HTMLElement ? document.activeElement : null;

  useEffect(() => {
    const midnight = Date.parse(`${day}T00:00:00+07:00`) + 86_400_000;
    const timer = setTimeout(() => {
      setDay(vietnamDate(new Date()));
      setRecordState(null);
      dispatch({ type: "reset", tasks: demoTasks.map((task) => ({ ...task, done: false })) });
      setHabits(demoHabits.map((habit) => ({ ...habit, recorded: false })));
    }, Math.max(0, midnight - Date.now()));
    return () => clearTimeout(timer);
  }, [day]);

  const setRecordGoal = (id: string | null) => {
    if (id) resultOpener.current = focused();
    setRecordState(id);
  };
  const yearGoals = demoYearGoals.map((goal) => goal.id === "g-run" ? { ...goal, resultNote: `Buổi gần nhất: ${results.distance}km · pace ${results.pace}/km. Đích: 10km · pace 6:00/km.` } : { ...goal, result: { value: 3 + Number(results.finishedBook), target: 12, unit: "cuốn" } });

  // shortcut: session-only demo state; replace with dated account storage when the backend is connected.
  return <DailyActivity.Provider value={{
    priority, setPriority, results, resultNotice, saveResult: (next) => { setResults(next); setResultNotice("Đã ghi kết quả thực tế trong phiên xem thử."); }, recordGoal, setRecordGoal,
    toggleTask: (id) => {
      const task = tasks.find((entry) => entry.id === id);
      dispatch({ type: "toggleDone", id });
      if (task && !task.done && (id === "t1" || id === "t3")) setRecordGoal(task.goalId ?? null);
    },
    shortGoals: demoShortGoals.map((goal) => ({ ...goal, value: goal.goalId === "g-run" ? results.bestDistance : results.pages })),
    yearGoals,
    addTaskOpen, setAddTaskOpen,
    openTask: (id, opener) => {
      taskOpener.current = opener ?? focused();
      setTaskId(id);
      setTaskOpen(true);
    },
    openGoal: (id, opener) => {
      goalOpener.current = opener ?? focused();
      setGoalId(id);
      setGoalOpen(true);
    },
    day, tasks, habits: habits.filter((habit) => isHabitDue(habit, day)), dispatch,
    toggleHabit: (id) => setHabits((list) => list.map((habit) => habit.id === id ? { ...habit, recorded: !habit.recorded } : habit)),
  }}>{children}<NewTaskSheet />
    <TaskSheet task={tasks.find((task) => task.id === taskId)} open={taskOpen} onOpenChange={setTaskOpen} finalFocusRef={taskOpener} />
    <GoalSheet goal={yearGoals.find((goal) => goal.id === goalId)} open={goalOpen} onOpenChange={setGoalOpen} finalFocusRef={goalOpener} />
    <ResultSheet finalFocusRef={resultOpener} />
  </DailyActivity.Provider>;
}

export function useDailyActivity() {
  const activity = useContext(DailyActivity);
  if (!activity) throw new Error("DailyActivityProvider is required.");
  return activity;
}
