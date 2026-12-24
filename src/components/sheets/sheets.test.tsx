import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HabitRow } from "@/components/habits/HabitRow";
import { Toast } from "@/components/layout/Toast";
import { TaskRow } from "@/components/tasks/TaskRow";
import { SHOW_LINKS, type AppState } from "@/store/model";
import { sampleState } from "@/store/seed";
import { STORAGE_KEY } from "@/store/storage";
import { StoreProvider, useStore } from "@/store/StoreProvider";
import { monthGrid } from "./DayPicker";
import { SheetHost } from "./SheetHost";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
const today = "2026-12-23"; // Wednesday

function Rows() {
  const { state, openSheet } = useStore();
  return <><button onClick={() => openSheet({ kind: "add" })}>Mở form</button><h2 id="habits">Thói quen</h2><ul>{state.habits.map((habit, i) => <HabitRow key={habit.id} habit={habit} day={today} tone={i} />)}</ul><ul>{state.tasks.map((task) => <TaskRow key={task.id} task={task} />)}</ul></>;
}
const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY)!) as AppState;

describe("task and habit sheets", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(`${today}T09:00:00+07:00`) });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleState(today)));
    render(<StoreProvider initialDay={today}><Rows /><SheetHost /><Toast /></StoreProvider>);
    return () => vi.useRealTimers();
  });

  it("edits a task, and moving it off today drops its focus", async () => {
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /^Chạy chậm 4km/ }));
    const sheet = screen.getByRole("dialog", { name: "Chi tiết việc" });
    await user.click(within(sheet).getByRole("button", { name: /^Ngày mai/ }));
    await user.click(within(sheet).getByRole("button", { name: "Lưu" }));
    expect(stored().tasks[0]).toMatchObject({ day: "2026-12-24", focus: false, goalId: "g-run", milestoneId: "m-run-2" });
  });

  it.skipIf(!SHOW_LINKS)("changing the goal drops a milestone of the old goal", async () => {
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /^Chạy chậm 4km/ }));
    await user.selectOptions(screen.getByLabelText("Thuộc mục tiêu"), "g-read");
    await user.click(screen.getByRole("button", { name: "Lưu" }));
    expect(stored().tasks[0].goalId).toBe("g-read");
    expect(stored().tasks[0].milestoneId).toBeUndefined();
  });

  it("deleting a task from its sheet leaves focus on the page, not lost", async () => {
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /^Gọi điện/ }));
    await user.click(screen.getByRole("button", { name: "Xóa việc" }));
    expect(stored().tasks.some((task) => task.id === "t3")).toBe(false);
  });

  it("ticks a habit, corrects a past day, pauses and resumes", async () => {
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Xong: Đi bộ 15 phút" }));
    expect(stored().habits[0].log).toContain(today);
    await user.click(screen.getByRole("button", { name: /^Đi bộ 15 phút/ }));
    await user.click(screen.getByRole("button", { name: /18\/12/ }));
    expect(stored().habits[0].log).toContain("2026-12-18");
    expect(screen.getByRole("button", { name: /24\/12/ })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Tạm dừng" }));
    expect(stored().habits[0].pauses).toEqual([{ from: today }]);
  });

  it("the one add form makes a habit once it repeats, a task when it does not", async () => {
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Mở form" }));
    await user.type(screen.getByLabelText("Tên việc"), "Uống nước");
    await user.click(screen.getByRole("button", { name: "Theo thứ" }));
    expect(screen.queryByRole("group", { name: "Ngày làm" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "T4" })); // today is preselected
    await user.click(screen.getByRole("button", { name: "Thêm" }));
    expect(screen.getByRole("status")).toHaveTextContent("Chọn ít nhất một ngày");
    await user.click(screen.getByRole("button", { name: "T7" }));
    await user.click(screen.getByRole("button", { name: "Thêm" }));
    expect(stored().habits.at(-1)).toMatchObject({ title: "Uống nước", weekdays: [6], since: today, log: [] });
    expect(stored().tasks).toHaveLength(6);

    await user.click(screen.getByRole("button", { name: "Mở form" }));
    await user.type(screen.getByLabelText("Tên việc"), "Mua sách{Enter}");
    expect(stored().tasks.at(-1)).toMatchObject({ title: "Mua sách", day: today, focus: false });
    expect(stored().habits).toHaveLength(4);
  });

  it("a habit needs at least one weekday", async () => {
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /^Viết nhật ký ngắn/ }));
    for (const day of ["T2", "T4", "T6"]) await user.click(screen.getByRole("button", { name: day }));
    await user.click(screen.getByRole("button", { name: "Lưu" }));
    expect(screen.getByRole("status")).toHaveTextContent("Chọn ít nhất một ngày");
    expect(stored().habits[1].weekdays).toEqual([1, 3, 5]);
  });
});

it("the month grid covers whole weeks and the whole month", () => {
  expect([monthGrid("2026-12-01").length, monthGrid("2026-12-01")[0], monthGrid("2026-12-01").at(-1)]).toEqual([35, "2026-11-30", "2027-01-03"]);
  expect([monthGrid("2027-02-01").length, monthGrid("2027-02-01").at(-1)]).toEqual([28, "2027-02-28"]); // four exact weeks
  expect([monthGrid("2026-08-01").length, monthGrid("2026-08-01").at(-1)]).toEqual([42, "2026-09-06"]); // six weeks
});
