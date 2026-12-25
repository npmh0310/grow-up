import { act as run, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { goalProgress, habitRate, habitStreak, nextStep, priorityGoal, tasksOn, weekOf, weekStats, type AppState, type Habit, type Task } from "./model";
import { reducer } from "./reducer";
import { emptyState, sampleState } from "./seed";
import { BACKUP_KEY, parseState, STORAGE_KEY } from "./storage";
import { StoreProvider, useOverlay, useStore } from "./StoreProvider";
import { parseAmount } from "./validate";

const today = "2026-12-23"; // Wednesday
const task = (id: string, extra: Partial<Task> = {}): Task => ({ id, title: id, focus: false, ...extra });
const withTasks = (...tasks: Task[]): AppState => ({ ...emptyState(), tasks });
const habit = (extra: Partial<Habit> = {}): Habit => ({ id: "h", title: "h", icon: "🌱", since: "2026-12-01", log: [], ...extra });

describe("model", () => {
  it("weeks run Monday to Sunday", () => {
    expect(weekOf(today)).toEqual(["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"]);
    expect(weekOf("2026-12-27")[0]).toBe("2026-12-21");
  });

  it("today carries unfinished work; past days show only what was done", () => {
    const state = withTasks(task("late", { day: "2026-12-20" }), task("now", { day: today }), task("next", { day: "2026-12-24" }), task("some day"), task("done", { day: "2026-12-20", doneAt: "2026-12-22" }));
    const ids = (day: string) => tasksOn(state, day, today).map((entry) => entry.id);
    expect(ids(today)).toEqual(["late", "now"]);
    expect(ids("2026-12-24")).toEqual(["next"]);
    expect(ids("2026-12-22")).toEqual(["done"]);
    expect(ids("2026-12-20")).toEqual([]);
  });

  it("days off and pauses neither break a streak nor count against the rate", () => {
    const monWedFri = habit({ weekdays: [1, 3, 5], log: ["2026-12-16", "2026-12-18", "2026-12-21"] });
    expect(habitStreak(monWedFri, today)).toBe(3);
    expect(habitRate(monWedFri, "2026-12-14", "2026-12-20")).toEqual({ due: 3, done: 2 });
    const paused = habit({ log: ["2026-12-18", "2026-12-22"], pauses: [{ from: "2026-12-19", to: "2026-12-22" }] });
    expect(habitStreak(paused, today)).toBe(2);
    expect(habitRate(paused, "2026-12-18", "2026-12-22")).toEqual({ due: 2, done: 2 });
  });

  it("next step: work in today first, then undated, then planned for later", () => {
    const state = { ...withTasks(task("other", { goalId: "g" }), task("a", { goalId: "g", milestoneId: "m2" }), task("b", { goalId: "g", milestoneId: "m2", day: today })), milestones: [{ id: "m1", goalId: "g", title: "1", doneAt: today }, { id: "m2", goalId: "g", title: "2" }] };
    expect(nextStep(state, "g", today)?.id).toBe("b");
    const later = reducer(state, { type: "planTask", id: "b", day: "2026-12-24" });
    expect(nextStep(later, "g", today)?.id).toBe("other");
    expect(nextStep(withTasks(task("only", { goalId: "g", day: "2026-12-30" })), "g", today)?.id).toBe("only");
  });

  it("measures up and down, and clamps", () => {
    const goal = { id: "g", title: "Giảm cân", year: 2026, status: "active" as const, metric: { start: 70, target: 60, unit: "kg" } };
    const at = (value: number) => goalProgress({ ...emptyState(), goals: [goal], metricLogs: [{ id: "1", goalId: "g", day: "2026-12-01", value: 69 }, { id: "2", goalId: "g", day: today, value }] }, goal);
    expect(at(65)).toMatchObject({ percent: 50, label: "65/60 kg" });
    expect(at(75).percent).toBe(0);
    expect(at(55).percent).toBe(100);
    expect(goalProgress(emptyState(), { ...goal, metric: undefined })).toMatchObject({ empty: true, label: "Đang làm" });
  });

  it("priority falls back when the chosen goal is paused", () => {
    const sample = sampleState(today);
    const paused = reducer(sample, { type: "put", list: "goals", item: { ...sample.goals[0], status: "paused" } });
    expect(priorityGoal(paused)?.id).toBe("g-read");
  });

  it("week stats count only that week", () => {
    const stats = weekStats(sampleState(today), "2026-12-14", today);
    expect(stats.tasksDone.map((entry) => entry.id)).toEqual(["t6"]);
    expect(stats.metrics).toMatchObject([{ from: 2, to: 3 }]);
  });
});

describe("reducer", () => {
  it("rejects a 4th focus task and future habit days", () => {
    const state = withTasks(...["1", "2", "3"].map((id) => task(id, { day: today, focus: true })), task("4", { day: today }));
    expect(reducer(state, { type: "toggleFocus", id: "4", today })).toBe(state);
    const habits = { ...emptyState(), habits: [habit()] };
    expect(reducer(habits, { type: "toggleHabit", id: "h", day: "2026-12-24", today })).toBe(habits);
  });

  it("deleting a goal keeps its tasks and habits, unlinked", () => {
    const next = reducer(sampleState(today), { type: "remove", list: "goals", id: "g-run" });
    expect(next.tasks).toHaveLength(6);
    expect(next.habits).toHaveLength(3);
    expect([...next.tasks, ...next.habits].some((entry) => entry.goalId === "g-run")).toBe(false);
    expect(next.tasks.some((entry) => entry.milestoneId?.startsWith("m-run"))).toBe(false);
    expect([...next.milestones, ...next.metricLogs].some((entry) => entry.goalId === "g-run")).toBe(false);
  });

  it("moves a milestone past other goals' entries and stops at the edge", () => {
    const state = { ...emptyState(), milestones: [{ id: "a", goalId: "g", title: "" }, { id: "x", goalId: "other", title: "" }, { id: "b", goalId: "g", title: "" }] };
    expect(reducer(state, { type: "moveMilestone", id: "b", by: -1 }).milestones.map((entry) => entry.id)).toEqual(["b", "x", "a"]);
    expect(reducer(state, { type: "moveMilestone", id: "a", by: -1 })).toBe(state);
  });
});

it("reads its own output and refuses anything malformed", () => {
  const sample = sampleState(today);
  expect(parseState(JSON.stringify(sample))).toEqual(sample);
  for (const bad of ["{", "null", "{}", JSON.stringify({ ...sample, version: 2 }), JSON.stringify({ ...sample, tasks: [{ id: 1 }] }), JSON.stringify({ ...sample, tasks: [sample.tasks[0], sample.tasks[0]] }), JSON.stringify({ ...sample, reviews: [{ id: today, answers: ["a"] }] })]) expect(parseState(bad)).toBeNull();
});

it("parses Vietnamese decimals", () => {
  expect(parseAmount("3,5")).toBe(3.5);
  for (const bad of ["", "abc", "-1", "1e9"]) expect(parseAmount(bad)).toBeNull();
});

function Probe() {
  const { ready, state, today: day, act } = useStore();
  const { undo, toast, saveFailed } = useOverlay();
  return <>
    <output>{ready ? `${day}:${state.tasks.map((entry) => entry.id).join(",")}` : "loading"}</output>
    <button onClick={() => act({ type: "remove", list: "tasks", id: "a" }, { message: "Đã xóa", undo: true })}>xóa</button>
    <button onClick={undo}>hoàn tác</button>
    <p>{toast?.message}</p>{saveFailed && <p>không lưu được</p>}
  </>;
}
const mount = () => render(<StoreProvider initialDay={today}><Probe /></StoreProvider>);

it("a message or a form does not draw the page again", async () => {
  localStorage.clear();
  let drawn = 0, store!: ReturnType<typeof useStore>;
  const Page = () => { const now = useStore(); useEffect(() => { drawn++; store = now; }); return null; };
  const Over = () => { const { toast, sheet } = useOverlay(); return <p>{toast?.message}{sheet?.kind}</p>; };
  render(<StoreProvider initialDay={today}><Page /><Over /></StoreProvider>);
  await waitFor(() => expect(store.ready).toBe(true));
  const before = drawn;
  run(() => store.notify("Xong"));
  expect(screen.getByText("Xong")).toBeInTheDocument();
  run(() => store.openSheet({ kind: "lines" }));
  expect(screen.getByText("lines")).toBeInTheDocument();
  run(() => store.closeSheet());
  expect(drawn).toBe(before);
});

describe("StoreProvider", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(`${today}T09:00:00+07:00`) });
    return () => vi.useRealTimers();
  });
  const store = () => parseState(localStorage.getItem(STORAGE_KEY)!)!;

  it("saves a change, survives a reload, and undoes it", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(withTasks(task("a"), task("b"))));
    const user = userEvent.setup();
    const view = mount();
    await user.click(screen.getByText("xóa"));
    expect(store().tasks.map((entry) => entry.id)).toEqual(["b"]);
    view.unmount();
    mount();
    expect(screen.getByRole("status")).toHaveTextContent(`${today}:b`);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(withTasks(task("a"), task("b"))));
    run(() => { window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY, newValue: localStorage.getItem(STORAGE_KEY) })); });
    expect(screen.getByRole("status")).toHaveTextContent(`${today}:a,b`);
    await user.click(screen.getByText("xóa"));
    await user.click(screen.getByText("hoàn tác"));
    expect(store().tasks).toHaveLength(2);
  });

  it("builds on another tab's save even before its event arrives, and refuses a stale undo", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(withTasks(task("a"), task("b"))));
    const user = userEvent.setup();
    mount();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(withTasks(task("a"), task("b"), task("c"))));
    await user.click(screen.getByText("xóa"));
    expect(store().tasks.map((entry) => entry.id)).toEqual(["b", "c"]);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(withTasks(task("d"))));
    await user.click(screen.getByText("hoàn tác"));
    expect(store().tasks.map((entry) => entry.id)).toEqual(["d"]);
    expect(screen.getByText(/không hoàn tác được/)).toBeInTheDocument();
  });

  it("a rejected action that picks up another tab's save also drops the old undo", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(withTasks(task("a"), task("b"))));
    const user = userEvent.setup();
    mount();
    await user.click(screen.getByText("xóa"));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(withTasks(task("d"))));
    await user.click(screen.getByText("xóa"));
    await user.click(screen.getByText("hoàn tác"));
    expect(store().tasks.map((entry) => entry.id)).toEqual(["d"]);
  });

  it("keeps a copy of unreadable data", () => {
    localStorage.setItem(STORAGE_KEY, "{hỏng");
    mount();
    expect(localStorage.getItem(BACKUP_KEY)).toBe("{hỏng");
    expect(screen.getByText(/Đã giữ một bản sao/)).toBeInTheDocument();
  });

  it("says so when the browser refuses to save", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(withTasks(task("a"))));
    mount();
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("full"); });
    await userEvent.click(screen.getByText("xóa"));
    spy.mockRestore();
    expect(screen.getByText("không lưu được")).toBeInTheDocument();
  });

  it("moves to the new day when the app comes back", () => {
    mount();
    vi.setSystemTime(new Date("2026-12-24T07:00:00+07:00"));
    run(() => { document.dispatchEvent(new Event("visibilitychange")); });
    expect(screen.getByRole("status")).toHaveTextContent(/^2026-12-24/);
  });
});
