import { DailyActivityProvider } from "@/components/activity/DailyActivity";
import { vietnamDate } from "@/lib/dates";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import YearPage from "./page";

vi.mock("next/server", () => ({ connection: async () => undefined }));
vi.mock("next/navigation", () => ({ usePathname: () => "/preview/year" }));

describe("Năm nay", () => {
  it("shows annual goals separately from daily tasks with a real next-step destination", async () => {
    render(<DailyActivityProvider initialDay={vietnamDate(new Date())}>{await YearPage()}</DailyActivityProvider>);
    expect(screen.getByRole("heading", { level: 1, name: "Năm nay" })).toBeInTheDocument();
    expect(screen.getByText(/\d{4} · Những đích đáng dành thời gian/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Đọc xong 12 cuốn sách trong năm" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Làm bước tiếp theo" }).map((link) => link.getAttribute("href"))).toEqual(["/preview/today#task-t3", "/preview/today#task-t2"]);
    expect(screen.getByText(/Mục tiêu và tiến độ là dữ liệu mẫu/)).toBeInTheDocument();
  });
});
