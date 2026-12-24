import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { Toast } from "@/components/layout/Toast";
import type { AppState, Task } from "@/store/model";
import { sampleState } from "@/store/seed";
import { STORAGE_KEY } from "@/store/storage";
import { StoreProvider, StoreReady } from "@/store/StoreProvider";
import { ReviewView } from "./ReviewView";

const WED = "2026-12-23";

function renderReview(state: AppState = sampleState(WED), day = WED) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  render(<StoreProvider initialDay={day}><StoreReady><ReviewView /></StoreReady><Toast /></StoreProvider>);
  return userEvent.setup();
}
const stored = (): AppState => JSON.parse(localStorage.getItem(STORAGE_KEY)!);
const first = () => screen.getByLabelText("Tuần này làm được gì?");

beforeEach(() => localStorage.clear());

describe("ReviewView", () => {
  it("opens last week while it has no review, with numbers from the records", () => {
    renderReview();
    expect(screen.getByText("Tuần trước")).toBeInTheDocument();
    expect(screen.getByText("14/12 đến 20/12")).toBeInTheDocument();
    // t6 was finished on 19/12, milestone 1 on 14/12.
    const stats = screen.getByRole("heading", { name: "Số liệu của tuần" }).closest("section")!;
    expect(within(stats).getByText("Việc xong").nextSibling).toHaveTextContent("1");
    expect(within(stats).queryByText("Chặng xong")).not.toBeInTheDocument();
    expect(within(stats).getByText("Chạy 10km không nghỉ")).toBeInTheDocument();
    // The chart follows the chosen week.
    expect(within(stats).getByText("1 việc xong")).toBeInTheDocument();
  });

  it("opens this week on Sunday and never goes past it", () => {
    renderReview(sampleState("2026-12-27"), "2026-12-27");
    expect(screen.getByText("Tuần này")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tuần sau" })).toBeDisabled();
  });

  it("saves under the Monday id and can edit the saved week", async () => {
    const user = renderReview();
    const save = screen.getByRole("button", { name: "Lưu tuần" });
    expect(save).toBeDisabled();
    await user.type(first(), "Chạy đủ 3 buổi");
    await user.click(save);
    expect(stored().reviews).toEqual([{ id: "2026-12-14", answers: ["Chạy đủ 3 buổi", "", ""] }]);
    expect(screen.getByText(/Đã lưu\. Sửa chữ/)).toBeInTheDocument();
    await user.type(first(), " nữa");
    await user.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    expect(stored().reviews[0].answers[0]).toBe("Chạy đủ 3 buổi nữa");
    // Overwriting can be undone.
    await user.click(screen.getByRole("button", { name: "Hoàn tác" }));
    expect(stored().reviews[0].answers[0]).toBe("Chạy đủ 3 buổi");
  });

  it("keeps unsaved text when switching weeks and says so", async () => {
    const user = renderReview();
    await user.type(first(), "Nháp dở");
    await user.click(screen.getByRole("button", { name: "Tuần sau" }));
    expect(screen.getByText(/Đã giữ bản nháp tuần 14\/12/)).toBeInTheDocument();
    expect(first()).toHaveValue("");
    await user.click(screen.getByRole("button", { name: "Tuần trước" }));
    expect(first()).toHaveValue("Nháp dở");
    expect(stored().reviews).toEqual([]);
  });

  it("turns each line of the third answer into a task for next Monday", async () => {
    const user = renderReview();
    const make = screen.getByRole("button", { name: "Tạo việc từ câu Tuần tới đổi gì" });
    expect(make).toBeDisabled();
    await user.type(screen.getByLabelText("Tuần tới đổi gì?"), "Ngủ trước 23h{enter}Chạy sáng thứ Bảy");
    await user.click(make);
    const created = stored().tasks.filter((task: Task) => task.day === "2026-12-21" && !task.goalId);
    expect(created.map((task: Task) => task.title)).toEqual(["Ngủ trước 23h", "Chạy sáng thứ Bảy"]);
    expect(screen.getByText(/Đã tạo 2 việc/)).toBeInTheDocument();
  });

  it("lists saved weeks; choosing one opens it", async () => {
    const state = { ...sampleState(WED), reviews: [{ id: "2026-12-07", answers: ["Tuần đầu tiên", "", ""] as [string, string, string] }] };
    const user = renderReview(state);
    const list = screen.getByRole("heading", { name: "Các tuần đã nhìn lại" }).closest("section")!;
    await user.click(within(list).getByRole("button", { name: /7\/12 đến 13\/12/ }));
    expect(first()).toHaveValue("Tuần đầu tiên");
  });
});
