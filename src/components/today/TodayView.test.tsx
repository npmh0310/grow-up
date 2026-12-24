import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { SheetHost } from "@/components/sheets/SheetHost";
import { Toast } from "@/components/layout/Toast";
import type { AppState } from "@/store/model";
import { sampleState } from "@/store/seed";
import { STORAGE_KEY } from "@/store/storage";
import { StoreProvider, StoreReady } from "@/store/StoreProvider";
import { TodayView } from "./TodayView";

const WED = "2026-12-23";

function renderToday(state: AppState = sampleState(WED)) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  render(<StoreProvider initialDay={WED}><StoreReady><TodayView /></StoreReady><SheetHost /><Toast /></StoreProvider>);
  return userEvent.setup();
}
const section = (name: RegExp | string) => screen.getByRole("heading", { name }).closest("section")!;
const titles = (root: HTMLElement) => within(root).getAllByRole("listitem").map((item) => within(item).getAllByRole("button")[1].textContent);

beforeEach(() => localStorage.clear());

it("opens on the day tapped on Home", () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleState(WED)));
  render(<StoreProvider initialDay={WED}><StoreReady><TodayView initialDay="2026-12-26" /></StoreReady></StoreProvider>);
  expect(screen.getByRole("button", { name: /26\/12/ })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByText("Chạy thử 5km cuối tuần")).toBeInTheDocument();
});

describe("TodayView", () => {
  it("orders habits, focus, other work, then folded done and unscheduled lists", () => {
    const state = sampleState(WED);
    state.tasks.push({ id: "t7", title: "Dọn tủ sách", focus: false });
    renderToday(state);
    expect(within(section("Thói quen")).getByRole("button", { name: /^Đi bộ 15 phút/ })).toBeInTheDocument();
    expect(within(section(/Quan trọng/)).getAllByRole("listitem")).toHaveLength(2);
    expect(within(section(/Việc khác/)).getByText("Chọn cuốn sách tiếp theo")).toBeInTheDocument();
    const unplanned = screen.getByRole("heading", { name: "Chưa hẹn ngày" }).closest("details")!;
    expect(unplanned).not.toHaveAttribute("open");
    expect(within(unplanned).getByText("Dọn tủ sách")).toBeInTheDocument();
  });

  it("picks another day of the week, moves between weeks and returns to today", async () => {
    const user = renderToday();
    await user.click(screen.getByRole("button", { name: /Thứ Bảy, 26/ }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Thứ Bảy");
    expect(screen.getByText(/^26 tháng 12/)).toBeInTheDocument();
    expect(screen.getByText("Chạy thử 5km cuối tuần")).toBeInTheDocument();
    expect(screen.queryByText("Gọi điện hỏi thăm ba mẹ")).not.toBeInTheDocument();
    // Future days: habits cannot be ticked yet.
    expect(screen.getByRole("button", { name: "Xong: Đi bộ 15 phút" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Tuần trước" }));
    expect(screen.getByRole("button", { name: /Thứ Bảy, 19/ })).toHaveAttribute("aria-pressed", "true");
    const done = screen.getByRole("heading", { name: "Đã xong" }).closest("details")!;
    expect(within(done).getByText("Mua giày chạy vừa chân")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Thêm việc/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Về hôm nay" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/^Hôm nay/);
  });

  it("+ Thêm việc opens the add sheet on the chosen day", async () => {
    const user = renderToday();
    await user.click(screen.getByRole("button", { name: /Thứ Sáu, 25/ }));
    await user.click(screen.getByRole("button", { name: /Thêm việc/ }));
    const sheet = screen.getByRole("dialog", { name: "Thêm việc" });
    expect(within(sheet).getByRole("button", { name: /25\/12/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("ticking a task moves it to Đã xong with undo; finishing all shows the cheer", async () => {
    const state = sampleState(WED);
    state.tasks = state.tasks.filter((task) => task.id === "t3");
    const user = renderToday(state);
    expect(titles(section(/Việc/))).toEqual(["Gọi điện hỏi thăm ba mẹ"]);
    await user.click(screen.getByRole("button", { name: "Xong: Gọi điện hỏi thăm ba mẹ" }));
    expect(screen.getByText("Xong hết việc rồi!")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Đã xong" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Hoàn tác" }));
    expect(screen.queryByText("Xong hết việc rồi!")).not.toBeInTheDocument();
  });

  it("an empty day says so instead of the cheer", () => {
    renderToday({ ...sampleState(WED), tasks: [] });
    expect(screen.getByRole("heading", { name: "Ngày này còn trống" })).toBeInTheDocument();
    expect(screen.queryByText("Xong hết việc rồi!")).not.toBeInTheDocument();
  });
});

it("a future day shows the plan without ticking", async () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...sampleState("2026-12-23"), habits: [] }));
  render(<StoreProvider initialDay="2026-12-23"><StoreReady><TodayView /></StoreReady></StoreProvider>);
  await userEvent.click(screen.getByRole("button", { name: /Thứ Bảy/i }));
  expect(screen.getByRole("button", { name: "Xong: Chạy thử 5km cuối tuần" })).toBeDisabled();
});
