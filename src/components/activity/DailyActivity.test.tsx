import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { demoHabits, isHabitDue } from "@/fixtures/today";
import { DailyActivityProvider, useDailyActivity } from "./DailyActivity";

afterEach(() => vi.useRealTimers());
function Probe() {
  const { day, tasks, habits, dispatch } = useDailyActivity();
  return <>
    <output>{day}</output><output>{String(tasks.find((task) => task.id === "t2")?.done)}</output>
    <button onClick={() => dispatch({ type: "toggleDone", id: "t2" })}>Tick task</button>
    {habits.map((habit) => <p key={habit.id}>{habit.title}: {String(habit.recorded)}</p>)}
  </>;
}

describe("Daily schedule", () => {
  it("shows daily reading every day and scheduled journaling only on its weekdays", () => {
    const reading = demoHabits.find((habit) => habit.id === "h3")!;
    const journal = demoHabits.find((habit) => habit.id === "h2")!;
    for (const day of ["2026-11-23", "2026-11-24", "2026-11-25", "2026-11-29"]) expect(isHabitDue(reading, day)).toBe(true);
    expect(isHabitDue(journal, "2026-11-23")).toBe(true);
    expect(isHabitDue(journal, "2026-11-24")).toBe(false);
    expect(isHabitDue(journal, "2026-11-25")).toBe(true);
  });

  it("rolls into a fresh calendar day at Vietnam midnight while the page stays open", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-24T16:59:59Z"));
    render(<DailyActivityProvider initialDay="2026-11-24"><Probe /></DailyActivityProvider>);
    expect(screen.queryByText(/Viết nhật ký ngắn/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tick task" }));
    expect(screen.getByText("true")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByText("2026-11-25")).toBeInTheDocument();
    expect(screen.getByText("false")).toBeInTheDocument();
    expect(screen.getByText("Viết nhật ký ngắn: false")).toBeInTheDocument();
  });
});
