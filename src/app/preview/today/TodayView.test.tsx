import { DailyActivityProvider, useDailyActivity } from "@/components/activity/DailyActivity";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TodayView } from "./TodayView";

vi.mock("next/navigation", () => ({ usePathname: () => "/preview/today" }));

beforeEach(() => { vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-11-23T10:00:00Z")); });
afterEach(() => vi.restoreAllMocks());

// Stands in for the shell's "Thêm việc" buttons, which open the shared drawer.
function Opener() {
  const { setAddTaskOpen } = useDailyActivity();
  return <button type="button" onClick={() => setAddTaskOpen(true)}>Mở thêm việc</button>;
}
const renderToday = () => render(<DailyActivityProvider initialDay="2026-11-23"><Opener /><TodayView /></DailyActivityProvider>);

describe("Hôm nay", () => {
  it("giới hạn 3 việc trọng tâm và cập nhật số liệu theo state", async () => {
    const user = userEvent.setup();
    renderToday();
    // Dữ liệu mẫu: 2 trọng tâm, 1/5 việc xong.
    expect(screen.getByText("2/3 việc · xong 1")).toBeInTheDocument();
    expect(screen.getByText("20% · 1/5 việc")).toBeInTheDocument();

    // Thêm việc demo vào danh sách trọng tâm → đủ 3; drawer đóng và báo đã thêm.
    await user.click(screen.getByRole("button", { name: "Mở thêm việc" }));
    await user.type(screen.getByLabelText("Công việc mới"), "Chạy bộ buổi sáng");
    await user.selectOptions(screen.getByLabelText("Thêm vào"), "focus");
    await user.click(screen.getByRole("button", { name: "Thêm công việc" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Thêm việc" })).not.toBeInTheDocument());
    expect(screen.getByText('Đã thêm "Chạy bộ buổi sáng" vào việc trọng tâm.')).toBeInTheDocument();
    const focus = screen.getByRole("region", { name: "Việc trọng tâm" });
    expect(within(focus).getByRole("button", { name: "Xem chi tiết: Chạy bộ buổi sáng" })).toBeInTheDocument();
    expect(screen.getByText("3/3 việc · xong 1")).toBeInTheDocument();
    expect(screen.getByText("17% · 1/6 việc")).toBeInTheDocument();

    // Chọn việc thứ 4 làm trọng tâm bị từ chối kèm thông báo.
    await user.click(screen.getByRole("button", { name: "Tùy chọn cho Gọi điện hỏi thăm ba mẹ" }));
    await user.click(await screen.findByRole("menuitem", { name: /Đặt làm việc trọng tâm/ }));
    expect(screen.getByText(/Đã đủ 3 việc trọng tâm/)).toBeInTheDocument();
    expect(screen.getByText("3/3 việc · xong 1")).toBeInTheDocument();

    // Hoàn thành rồi mở lại: số liệu đổi theo.
    const box = screen.getByRole("checkbox", { name: "Hoàn thành: Chạy bộ buổi sáng" });
    await user.click(box);
    expect(screen.getByText("33% · 2/6 việc")).toBeInTheDocument();
    await user.click(screen.getByText(/Đã xong ·/));
    await user.click(screen.getByRole("checkbox", { name: "Hoàn thành: Chạy bộ buổi sáng" }));
    expect(screen.getByText("17% · 1/6 việc")).toBeInTheDocument();
  });

  it("kiểm tra tên việc, xem được lỗi và thử lại", async () => {
    const user = userEvent.setup();
    renderToday();
    await user.click(screen.getByRole("button", { name: "Mở thêm việc" }));
    await user.click(screen.getByRole("button", { name: "Thêm công việc" }));
    expect(screen.getByText("Nhập tên công việc.")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    if (!screen.getByText("Tiện ích bản xem thử").closest("details")!.open) await user.click(screen.getByText("Tiện ích bản xem thử"));
    await user.click(screen.getByRole("button", { name: "Xem thử" }));
    await user.click(screen.getByRole("menuitem", { name: "Lỗi tải" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Không tải được");
    await user.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(screen.getByRole("heading", { name: "Việc trọng tâm" })).toBeInTheDocument();
  });

  it("giữ focus trên menu khi việc chuyển danh sách", async () => {
    const user = userEvent.setup();
    renderToday();
    await user.click(screen.getByRole("button", { name: "Tùy chọn cho Gọi điện hỏi thăm ba mẹ" }));
    await user.click(await screen.findByRole("menuitem", { name: /Đặt làm việc trọng tâm/ }));
    const focus = screen.getByRole("region", { name: "Việc trọng tâm" });
    await waitFor(() =>
      expect(within(focus).getByRole("button", { name: "Tùy chọn cho Gọi điện hỏi thăm ba mẹ" })).toHaveFocus(),
    );
  });

  it("gắn lỗi giới hạn trọng tâm vào ô Thêm vào, xoá lỗi khi đóng drawer", async () => {
    const user = userEvent.setup();
    renderToday();
    await user.click(screen.getByRole("button", { name: "Mở thêm việc" }));
    await user.type(screen.getByLabelText("Công việc mới"), "Việc A");
    await user.selectOptions(screen.getByLabelText("Thêm vào"), "focus");
    await user.click(screen.getByRole("button", { name: "Thêm công việc" }));
    expect(screen.getByText(/Đã thêm "Việc A"/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Mở thêm việc" }));
    await user.type(screen.getByLabelText("Công việc mới"), "Việc B");
    await user.selectOptions(screen.getByLabelText("Thêm vào"), "focus");
    await user.click(screen.getByRole("button", { name: "Thêm công việc" }));
    expect(screen.getByRole("dialog", { name: "Thêm việc" })).toBeInTheDocument();
    expect(screen.getByLabelText("Thêm vào")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Công việc mới")).not.toHaveAttribute("aria-invalid");
    expect(screen.getByLabelText("Công việc mới")).toHaveValue("Việc B");

    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Mở thêm việc" }));
    expect(screen.getByLabelText("Thêm vào")).not.toHaveAttribute("aria-invalid");
  });

  it("đóng chi tiết việc thì focus về nút đã mở", async () => {
    const user = userEvent.setup();
    renderToday();
    const open = screen.getByRole("button", { name: "Xem chi tiết: Gọi điện hỏi thăm ba mẹ" });
    await user.click(open);
    expect(await screen.findByRole("dialog", { name: "Gọi điện hỏi thăm ba mẹ" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(open).toHaveFocus());
  });
  it("ghi nhận thói quen và bỏ ghi nhận cập nhật tiến độ", async () => {
    const user = userEvent.setup();
    renderToday();
    const habit = screen.getByRole("checkbox", { name: "Đi bộ 15 phút" });
    await user.click(habit);
    expect(habit).toBeChecked();
    expect(screen.getByRole("progressbar", { name: "Đã ghi nhận" })).toHaveAttribute("aria-valuetext", "2/3 thói quen");
    await user.click(habit);
    expect(habit).not.toBeChecked();
    expect(screen.getByRole("progressbar", { name: "Đã ghi nhận" })).toHaveAttribute("aria-valuetext", "1/3 thói quen");
  });

  it("menu xem thử giữ đủ trạng thái tải, danh sách dài và bình thường", async () => {
    const user = userEvent.setup();
    renderToday();
    const choose = async (name: string) => {
      if (!screen.getByText("Tiện ích bản xem thử").closest("details")!.open) await user.click(screen.getByText("Tiện ích bản xem thử"));
    await user.click(screen.getByRole("button", { name: "Xem thử" }));
      await user.click(screen.getByRole("menuitem", { name }));
    };
    await choose("Đang tải");
    expect(screen.getByText("Đang tải việc hôm nay…")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Việc hôm nay" })).not.toBeInTheDocument();
    await choose("Danh sách dài");
    const longCount = screen.getAllByRole("checkbox").length;
    await choose("Bình thường");
    expect(screen.getAllByRole("checkbox")).toHaveLength(8);
    expect(longCount).toBeGreaterThan(5);
  });

  it.each(["Để sau", "Ghi nhận"])("restores focus after %s on a measured task", async (action) => {
    const user = userEvent.setup();
    renderToday();
    await user.click(screen.getByRole("checkbox", { name: "Hoàn thành: Ghi lại quãng đường và pace buổi chạy" }));
    expect(screen.getByLabelText("Quãng đường (km)")).toHaveFocus();
    await user.click(screen.getByRole("button", { name: action }));
    expect(screen.queryByRole("form", { name: "Ghi kết quả chạy" })).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Đã xong · 2 việc")).toHaveFocus());
  });

});
