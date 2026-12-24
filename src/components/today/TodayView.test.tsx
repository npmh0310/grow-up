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
const titles = (el: HTMLElement) => within(el).getAllByRole("listitem").map((item) => within(item).getByRole("button", { name: /^Xong: / }).getAttribute("aria-label")!.slice(6));

beforeEach(() => localStorage.clear());

it("opens on the day tapped on Home", () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleState(WED)));
  render(<StoreProvider initialDay={WED}><StoreReady><TodayView initialDay="2026-12-26" /></StoreReady></StoreProvider>);
  expect(screen.getByRole("button", { name: /26\/12/ })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByText("Chạy thử 5km cuối tuần")).toBeInTheDocument();
});

describe("TodayView", () => {
  it("lists habits, then tasks with important first and done last, then unscheduled ones folded", () => {
    const state = sampleState(WED);
    state.tasks.push({ id: "t7", title: "Dọn tủ sách", focus: false });
    state.tasks.find((task) => task.id === "t3")!.doneAt = WED;
    renderToday(state);
    expect(within(section("Thói quen")).getByRole("button", { name: /^Đi bộ 15 phút/ })).toBeInTheDocument();
    expect(titles(section("Việc"))).toEqual(["Chạy chậm 4km", "Viết ba ý chính của chương vừa đọc", "Chọn cuốn sách tiếp theo", "Gọi điện hỏi thăm ba mẹ"]);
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
    expect(within(section("Việc")).getByText("Mua giày chạy vừa chân")).toBeInTheDocument();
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

  it("a ticked task stays in the list, counted, and can be undone", async () => {
    const state = sampleState(WED);
    state.tasks = state.tasks.filter((task) => task.id === "t3");
    const user = renderToday(state);
    expect(titles(section("Việc"))).toEqual(["Gọi điện hỏi thăm ba mẹ"]);
    await user.click(screen.getByRole("button", { name: "Xong: Gọi điện hỏi thăm ba mẹ" }));
    expect(titles(section("Việc"))).toEqual(["Gọi điện hỏi thăm ba mẹ"]);
    expect(section("Việc")).toHaveTextContent("1/1");
    await user.click(screen.getByRole("button", { name: "Hoàn tác" }));
    expect(section("Việc")).toHaveTextContent("0/1");
  });

  it("an empty day says so", () => {
    renderToday({ ...sampleState(WED), tasks: [] });
    expect(screen.getByText("Chưa có việc nào.")).toBeInTheDocument();
  });
});

it("a future day shows the plan without ticking", async () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...sampleState("2026-12-23"), habits: [] }));
  render(<StoreProvider initialDay="2026-12-23"><StoreReady><TodayView /></StoreReady></StoreProvider>);
  await userEvent.click(screen.getByRole("button", { name: /Thứ Bảy/i }));
  expect(screen.getByRole("button", { name: "Xong: Chạy thử 5km cuối tuần" })).toBeDisabled();
});
