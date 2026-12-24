import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SheetHost } from "@/components/sheets/SheetHost";
import { Toast } from "@/components/layout/Toast";
import { isStale, type AppState } from "@/store/model";
import { sampleState } from "@/store/seed";
import { STORAGE_KEY } from "@/store/storage";
import { StoreProvider, StoreReady } from "@/store/StoreProvider";
import { HomeHero, HomeView, reviewDue, reviewWeek } from "./HomeView";

const WED = "2026-12-23";

function renderHome(state: AppState = sampleState(WED), day = WED) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  render(<StoreProvider initialDay={day}><HomeHero quote={<p>Câu hay</p>} /><StoreReady header={false}><HomeView /></StoreReady><SheetHost /><Toast /></StoreProvider>);
  return userEvent.setup();
}
const list = (name: string) => screen.getByRole("list", { name });
const rows = (name: string) => within(list(name)).getAllByRole("button", { name: /^Xong: / }).map((row) => row.getAttribute("aria-label")!.slice(6));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

beforeEach(() => localStorage.clear());

describe("HomeView", () => {
  it("shows the greeting, the quote and the week, each day opening Hôm nay on it", () => {
    renderHome();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Trang chủ");
    expect(screen.getByText(/^Chào buổi/)).toBeInTheDocument();
    expect(screen.getByText("Câu hay")).toBeInTheDocument();
    const days = within(screen.getByRole("navigation", { name: "Các ngày trong tuần" })).getAllByRole("link");
    expect(days).toHaveLength(7);
    expect(days[2]).toHaveAttribute("aria-current", "date");
    expect(days[2]).toHaveAttribute("href", "/preview/today");
    expect(days[3]).toHaveAttribute("href", "/preview/today?day=2026-12-24");
    expect(screen.getByText(/dữ liệu mẫu/)).toBeInTheDocument();
    // Habits and tasks of the lists below, counted together.
    expect(screen.getByText("/7 xong")).toHaveTextContent("0/7 xong");
  });

  it("lists habits and today's tasks apart; a tick counts, keeps its place and can be undone", async () => {
    const user = renderHome();
    const tasks = ["Chạy chậm 4km", "Viết ba ý chính của chương vừa đọc", "Gọi điện hỏi thăm ba mẹ", "Chọn cuốn sách tiếp theo"];
    expect(rows("Thói quen")).toEqual(["Đi bộ 15 phút", "Viết nhật ký ngắn", "Đọc sách 30 phút"]);
    expect(rows("Việc hôm nay")).toEqual(tasks);
    expect(within(list("Việc hôm nay")).getByText("Hôm qua")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Xong: Đi bộ 15 phút" }));
    await user.click(screen.getByRole("button", { name: "Xong: Chạy chậm 4km" }));
    expect(screen.getByText("1/3")).toBeInTheDocument();
    expect(screen.getByText("1/4")).toBeInTheDocument();
    expect(rows("Việc hôm nay")).toEqual(tasks);
    await user.click(screen.getByRole("button", { name: "Hoàn tác" }));
    expect(screen.getByText("0/4")).toBeInTheDocument();
    expect(screen.getByText("1/3")).toBeInTheDocument();
  });

  it("a long day shows eight tasks, what is left first", () => {
    const state = sampleState(WED);
    state.tasks[0].doneAt = WED;
    for (let i = 0; i < 6; i++) state.tasks.push({ id: `x${i}`, title: `Việc ${i}`, day: WED, focus: false });
    renderHome(state);
    expect(rows("Việc hôm nay")).toHaveLength(8);
    expect(rows("Việc hôm nay")).not.toContain("Chạy chậm 4km");
    expect(screen.getByText("1/10")).toBeInTheDocument();
  });

  it("a row opens its sheet", async () => {
    const user = renderHome();
    await user.click(within(list("Việc hôm nay")).getByRole("button", { name: /^Gọi điện/ }));
    expect(screen.getByRole("dialog", { name: "Chi tiết việc" })).toBeInTheDocument();
  });

  it("an empty day offers to add a habit or a task", async () => {
    const user = renderHome({ ...sampleState(WED), tasks: [], habits: [] });
    await user.click(screen.getByRole("button", { name: "+ Thói quen" }));
    expect(screen.getByRole("dialog", { name: "Thêm thói quen" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "+ Thêm việc" }));
    expect(screen.getByRole("dialog", { name: "Thêm việc" })).toBeInTheDocument();
  });

  it("lists at most three goals of the year, the important one first, and leaves out the 100 things", () => {
    const state = sampleState(WED);
    state.priorityGoalId = "g-read";
    for (let i = 0; i < 4; i++) state.goals.push({ id: `g${i}`, title: `Mục tiêu ${i}`, year: 2026, status: "active" });
    renderHome(state);
    const links = within(screen.getByRole("heading", { name: "Năm nay" }).closest("section")!).getAllByRole("listitem").map((item) => within(item).getByRole("link"));
    expect(links).toHaveLength(3);
    expect(links[0]).toHaveAttribute("href", "/preview/year/g-read");
    expect(screen.queryByText("100 điều")).not.toBeInTheDocument();
  });
});

it("offers the review only on Sunday and Monday, until it is opened or written", () => {
  const on = (day: string, quietSince?: string) => reviewWeek({ ...sampleState(day), quietSince }, day);
  expect(on("2026-12-27")).toBe("2026-12-21");
  expect(on("2026-12-28")).toBe("2026-12-21");
  expect(on("2026-12-29")).toBeNull();
  expect(on("2026-12-28", "2026-12-27")).toBeNull();
  expect(on("2026-12-27", "2026-12-21")).toBe("2026-12-21");
  const sunday = sampleState("2026-12-27");
  sunday.reviews.push({ id: "2026-12-21", answers: ["a", "", ""] });
  expect(reviewWeek(sunday, "2026-12-27")).toBeNull();
});

it("puts Ghi số đo on a goal with no number for a week", async () => {
  const user = renderHome();
  await user.click(screen.getByRole("button", { name: "Ghi số đo: Chạy 10km không nghỉ" }));
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  const state = sampleState(WED);
  state.metricLogs.push({ id: "new", goalId: "g-run", day: WED, value: 4 });
  expect(isStale(state, state.goals.find((goal) => goal.id === "g-run")!, WED)).toBe(false);
});

it("with no goal, Năm nay offers to add one", async () => {
  const user = renderHome({ ...sampleState(WED), goals: [], metricLogs: [] });
  await user.click(screen.getByRole("button", { name: "+ Mục tiêu" }));
  expect(screen.getByRole("dialog")).toBeInTheDocument();
});

it("does not ask a newcomer to look back on a week they were not here", () => {
  const state = { ...sampleState("2026-12-23"), habits: [], tasks: [{ id: "t", title: "Việc đầu", focus: false, doneAt: "2026-12-23" }] };
  expect(reviewDue(state, "2026-12-23")).toBe(false);
  expect(reviewDue(state, "2026-12-27")).toBe(true);
  expect(reviewDue(sampleState("2026-12-23"), "2026-12-23")).toBe(true);
});
