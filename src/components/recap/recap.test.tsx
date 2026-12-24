import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it } from "vitest";
import { emptyState } from "@/store/seed";
import { STORAGE_KEY } from "@/store/storage";
import { StoreProvider } from "@/store/StoreProvider";
import { RecapView } from "./RecapView";
import { isRecapSeason, recapYear, yearStats } from "./yearStats";

afterEach(() => localStorage.clear());

it("counts only the chosen year, and paused days do not break a streak", () => {
  const stats = yearStats({
    ...emptyState(),
    tasks: [{ id: "a", title: "Cũ", focus: false, doneAt: "2025-12-31" }, { id: "b", title: "Mới", focus: false, doneAt: "2026-03-02" }],
    habits: [{ id: "h", title: "Đi bộ", icon: "x", since: "2025-12-01", log: ["2025-12-31", "2026-03-02", "2026-03-03", "2026-03-06", "2026-03-08"], pauses: [{ from: "2026-03-04", to: "2026-03-06" }] }],
    life: [{ id: "l", title: "Nấu ăn", doneAt: "2026-05-01" }],
  }, 2026, "2026-12-24");
  expect(stats).toMatchObject({ tasks: 1, habits: 4, activeDays: 5, busiest: 2, streak: { title: "Đi bộ", days: 3 } });
  expect(stats.life).toHaveLength(1);
});

it("January looks back at the year before", () => {
  expect([recapYear("2027-01-05"), recapYear("2026-12-24")]).toEqual([2026, 2026]);
  expect([isRecapSeason("2027-01-05"), isRecapSeason("2026-11-30")]).toEqual([true, false]);
});

it("steps through the cards and stops at both ends", async () => {
  const user = userEvent.setup();
  render(<StoreProvider initialDay="2026-12-24"><RecapView /></StoreProvider>);
  expect(screen.getByRole("button", { name: "Tấm trước" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Tấm sau" }));
  expect(screen.getByText("Chuỗi thói quen dài nhất")).toBeInTheDocument();
  await user.keyboard("{ArrowLeft}");
  expect(screen.getByText(/bạn đã tiến bộ trong/)).toBeInTheDocument();
});

it("says so when the year has nothing yet", () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(emptyState()));
  render(<StoreProvider initialDay="2026-12-24"><RecapView /></StoreProvider>);
  expect(screen.getByText("Chưa có gì để tổng kết")).toBeInTheDocument();
});
