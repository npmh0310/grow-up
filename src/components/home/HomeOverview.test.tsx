import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { DailyActivityProvider } from "@/components/activity/DailyActivity";
import { TodayView } from "@/app/preview/today/TodayView";
import { YearGoals } from "@/components/planning/YearGoals";
import { HomeOverview } from "./HomeOverview";

beforeEach(() => { vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-11-23T10:00:00Z")); });
afterEach(() => vi.restoreAllMocks());
function Harness() {
  const [page, setPage] = useState("home");
  return <DailyActivityProvider initialDay="2026-11-23">
    <button onClick={() => setPage("today")}>Sang Hôm nay</button><button onClick={() => setPage("year")}>Sang Năm nay</button><button onClick={() => setPage("home")}>Về Trang chủ</button>
    {page === "today" ? <TodayView /> : page === "year" ? <YearGoals /> : <HomeOverview energy={<aside aria-label="Câu tiếp năng lượng">Mỗi ngày một bước nhỏ.</aside>} />}
  </DailyActivityProvider>;
}

describe("Goal-first home", () => {
  it("opens the next task in a drawer in place and returns focus to the opener", async () => {
    const user = userEvent.setup(); render(<Harness />);
    const open = screen.getByRole("button", { name: "Mở công việc" });
    await user.click(open);
    const sheet = await screen.findByRole("dialog", { name: "Ghi lại quãng đường và pace buổi chạy" });
    expect(within(sheet).getByText("Chưa hoàn thành")).toBeInTheDocument();
    await user.click(within(sheet).getAllByRole("button", { name: "Đóng" }).at(-1)!);
    await waitFor(() => expect(open).toHaveFocus());
    expect(screen.getByRole("heading", { level: 1, name: "Trang chủ" })).toBeInTheDocument();
  });

  it("opens a year goal in a drawer, sets priority and records a result there", async () => {
    const user = userEvent.setup(); render(<Harness />);
    const title = screen.getByRole("button", { name: "Đọc xong 12 cuốn sách trong năm" });
    await user.click(title);
    const sheet = await screen.findByRole("dialog", { name: "Đọc xong 12 cuốn sách trong năm" });
    expect(within(sheet).getByRole("link", { name: /Làm bước tiếp theo/ })).toHaveAttribute("href", expect.stringMatching(/^\/preview\/today#task-/));
    await user.click(within(sheet).getByRole("button", { name: "Ưu tiên trên Trang chủ" }));
    expect(within(sheet).getByRole("button", { name: "Đang ưu tiên" })).toHaveAttribute("aria-pressed", "true");
    await user.click(within(sheet).getByRole("button", { name: "Cập nhật kết quả" }));
    // The result drawer stacks on top of the goal drawer; closing it lands back in the goal drawer.
    const result = await screen.findByRole("dialog", { name: "Cuốn sách đang đọc" });
    expect(within(result).getByRole("form", { name: "Ghi kết quả đọc" })).toBeInTheDocument();
    expect(screen.getAllByRole("form", { name: "Ghi kết quả đọc" })).toHaveLength(1);
    await user.click(within(result).getByRole("button", { name: "Để sau" }));
    await waitFor(() => expect(within(sheet).getByRole("button", { name: "Cập nhật kết quả" })).toHaveFocus());
    await user.keyboard("{Escape}");
    await waitFor(() => expect(title).toHaveFocus());
    expect(screen.getByRole("heading", { name: "Đọc xong cuốn sách đang dở" })).toBeInTheDocument();
    // The hero's parent-goal chip now names the prioritised goal and opens the same drawer.
    const chip = within(screen.getByRole("region", { name: "Đọc xong cuốn sách đang dở" })).getByRole("button", { name: "Đọc xong 12 cuốn sách trong năm" });
    await user.click(chip);
    expect(await screen.findByRole("dialog", { name: "Đọc xong 12 cuốn sách trong năm" })).toBeInTheDocument();
  });

  it("puts energy before one selected journey, and changes priority explicitly", async () => {
    const user = userEvent.setup(); render(<Harness />);
    expect(screen.getByRole("heading", { level: 1, name: "Trang chủ" })).toBeInTheDocument();
    expect(screen.getByText(/23 tháng 11/)).toBeInTheDocument();
    // Today's card shows at most three pending tasks; the rest fold into "+N".
    const today = screen.getByRole("region", { name: /Việc hôm nay/ });
    expect(within(screen.getByRole("list", { name: /Việc hôm nay/ })).getAllByRole("checkbox")).toHaveLength(3);
    expect(within(today).getByRole("link", { name: "+1 việc nữa · Xem tất cả" })).toHaveAttribute("href", "/preview/today");
    const heading = screen.getByRole("heading", { name: "Chạy liên tục 5km" });
    expect(screen.getByLabelText("Câu tiếp năng lượng").compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const stageArt = screen.getByRole("region", { name: "Chạy liên tục 5km" }).querySelector("img")!.getAttribute("src");
    expect(screen.getByRole("checkbox", { name: "Đọc sách 30 phút" })).toBeInTheDocument();
    // Priority is shown as a badge on Home; changing it lives in the goal drawer only.
    expect(screen.queryByRole("button", { name: "Ưu tiên chặng này" })).not.toBeInTheDocument();
    expect(within(screen.getByText("Ưu tiên").closest("li")!).getByRole("button", { name: /Chạy/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Đọc xong 12 cuốn sách trong năm" }));
    const sheet = await screen.findByRole("dialog", { name: "Đọc xong 12 cuốn sách trong năm" });
    await user.click(within(sheet).getByRole("button", { name: "Ưu tiên trên Trang chủ" }));
    await user.keyboard("{Escape}");
    expect(screen.getByRole("heading", { name: "Đọc xong cuốn sách đang dở" })).toBeInTheDocument();
    expect(within(screen.getByText("Ưu tiên").closest("li")!).getByRole("button", { name: "Đọc xong 12 cuốn sách trong năm" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Chạy liên tục 5km" })).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Đọc xong cuốn sách đang dở" }).querySelector("img")).toHaveAttribute("src", stageArt);
  });

  it("shares measurements across routes without adding run distances or converting task ticks into results", async () => {
    const user = userEvent.setup(); render(<Harness />);
    const record = screen.getByRole("button", { name: "Ghi kết quả" });
    await user.click(record);
    expect(await screen.findByRole("dialog", { name: "Buổi chạy của bạn" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("Quãng đường (km)")).toHaveFocus());
    const pace = screen.getByLabelText("Pace (phút:giây/km)");
    await user.clear(pace);
    await user.click(screen.getByRole("button", { name: "Ghi nhận" }));
    expect(pace).toHaveAccessibleDescription(/phút:giây/);
    expect(screen.getByLabelText("Quãng đường (km)")).not.toHaveAccessibleDescription(/phút:giây/);
    await user.type(pace, "6:40");
    await user.clear(screen.getByLabelText("Quãng đường (km)"));
    await user.type(screen.getByLabelText("Quãng đường (km)"), "4");
    await user.click(screen.getByRole("button", { name: "Ghi nhận" }));
    await waitFor(() => expect(record).toHaveFocus());
    expect(screen.getByRole("progressbar", { name: /Kết quả chặng/ })).toHaveAttribute("aria-valuenow", "4");
    await user.click(screen.getByRole("button", { name: "Sang Năm nay" }));
    expect(screen.getByRole("progressbar", { name: "Kết quả chặng: Chạy liên tục 5km" })).toHaveAttribute("aria-valuenow", "4");
    await user.click(screen.getByRole("button", { name: "Sang Hôm nay" }));
    await user.click(screen.getByRole("checkbox", { name: "Hoàn thành: Ghi lại quãng đường và pace buổi chạy" }));
    expect(screen.getByRole("form", { name: "Ghi kết quả chạy" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Để sau" }));
    await user.click(screen.getByRole("checkbox", { name: "Đọc sách 30 phút" }));
    await user.click(screen.getByRole("button", { name: "Về Trang chủ" }));
    expect(screen.getByRole("progressbar", { name: /Kết quả chặng/ })).toHaveAttribute("aria-valuenow", "4");
    expect(screen.getByRole("checkbox", { name: "Đọc sách 30 phút" })).toBeChecked();
  });

  it("ticks today's tasks in place and shows the habit streak", async () => {
    const user = userEvent.setup(); render(<Harness />);
    await user.click(screen.getByRole("checkbox", { name: "Viết ba ý chính của chương vừa đọc" }));
    expect(screen.getByText("2/5 xong")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Xem tất cả" })).toBeInTheDocument();
    expect(screen.getByText("6 ngày liền")).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Đọc sách 30 phút" }));
    expect(screen.getByText("7 ngày liền")).toBeInTheDocument();
  });

  it("rejects invalid results and requires explicit book completion", async () => {
    const user = userEvent.setup(); render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Sang Năm nay" }));
    const book = screen.getByRole("heading", { name: "Đọc xong 12 cuốn sách trong năm" }).closest("article")!;
    await user.click(within(book).getByRole("button", { name: "Cập nhật kết quả" }));
    const field = screen.getByLabelText("Trang hiện tại / 240");
    await user.clear(field); await user.type(field, "241");
    await user.click(screen.getByRole("button", { name: "Ghi nhận" }));
    expect(field).toHaveAttribute("aria-invalid", "true");
    await user.clear(field); await user.type(field, "240");
    await user.click(screen.getByRole("button", { name: "Ghi nhận" }));
    expect(within(book).getByRole("progressbar", { name: "Kết quả đã ghi nhận" })).toHaveAttribute("aria-valuenow", "3");
    await user.click(within(book).getByRole("button", { name: "Cập nhật kết quả" }));
    await user.click(screen.getByRole("checkbox", { name: "Tôi đã đọc xong cuốn này" }));
    await user.click(screen.getByRole("button", { name: "Ghi nhận" }));
    expect(within(book).getByRole("progressbar", { name: "Kết quả đã ghi nhận" })).toHaveAttribute("aria-valuenow", "4");
  });
});
