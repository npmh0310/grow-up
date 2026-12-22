import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DailyActivityProvider } from "@/components/activity/DailyActivity";
import { AppShell } from "./AppShell";

import { usePathname } from "next/navigation";
vi.mock("next/navigation", () => ({ usePathname: vi.fn(() => "/preview/components") }));
afterEach(() => {
  vi.mocked(usePathname).mockReturnValue("/preview/components");
  window.history.replaceState(null, "", "/");
});

function renderShell() {
  return render(<DailyActivityProvider initialDay="2026-11-23">
    <AppShell breadcrumb={[{ label: "Bản xem thử", href: "/preview" }, { label: "Thành phần giao diện" }]}>
      <h1>Thành phần giao diện</h1>
      <button type="button">Nút trong trang</button>
    </AppShell>
  </DailyActivityProvider>);
}

describe("AppShell", () => {
  it("has a skip link to main and marks the active route", () => {
    renderShell();
    expect(screen.getByRole("link", { name: "Bỏ qua điều hướng" })).toHaveAttribute("href", "#main");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main");
    const nav = screen.getByRole("navigation", { name: "Điều hướng chính" });
    screen.getByText("Tiện ích xem thử").closest("details")!.open = true;
    expect(within(nav).getByRole("link", { name: "Thành phần giao diện" })).toHaveAttribute("aria-current", "page");
    // Modules not built yet are not links.
    expect(within(nav).queryByRole("link", { name: /Công việc/ })).not.toBeInTheDocument();
    const upcoming = within(nav).getByText("Sắp có");
    expect(upcoming.closest("details")).not.toHaveAttribute("open");
    expect(within(nav).getByText(/Các module này chưa khả dụng/)).toBeInTheDocument();
  });

  it("drawer keeps focus inside, makes the page inert and closes after choosing a link", async () => {
    const user = userEvent.setup();
    renderShell();
    const menuButton = screen.getByRole("button", { name: "Mở menu cá nhân" });
    await user.click(menuButton);
    const drawer = screen.getByRole("dialog", { name: "Điều hướng" });

    for (let i = 0; i < 12; i += 1) {
      await user.tab();
      expect(drawer).toContainElement(document.activeElement as HTMLElement);
    }
    // Radix hides everything outside the modal from assistive tech.
    expect(screen.getByRole("button", { name: "Nút trong trang", hidden: true }).closest("[aria-hidden='true']")).not.toBeNull();

    await user.click(within(drawer).getByText("Tiện ích xem thử"));
    await user.click(within(drawer).getByRole("link", { name: "Màn hình tài khoản" }));
    expect(screen.queryByRole("dialog", { name: "Điều hướng" })).not.toBeInTheDocument();
  });

  it("Escape closes the drawer and returns focus to the menu button", async () => {
    const user = userEvent.setup();
    renderShell();
    const menuButton = screen.getByRole("button", { name: "Mở menu cá nhân" });
    await user.click(menuButton);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(menuButton).toHaveFocus();
  });

  it("mobile nav has five direct actions; the avatar opens the full menu", async () => {
    const user = userEvent.setup();
    renderShell();
    const mobile = screen.getByRole("navigation", { name: "Điều hướng nhanh" });
    const links = within(mobile).getAllByRole("link");
    expect(links.map((link) => [link.textContent?.trim(), link.getAttribute("href")])).toEqual([
      ["Trang chủ", "/"], ["Hôm nay", "/preview/today"],
      ["Năm nay", "/preview/year"], ["Cuộc đời", "/preview/life"],
    ]);
    expect(within(mobile).getAllByRole("button").map((button) => button.textContent?.trim())).toEqual(["Thêm việc"]);
    expect(within(mobile).queryByText("Menu")).not.toBeInTheDocument();
    const avatar = screen.getByRole("button", { name: "Mở menu cá nhân" });
    await user.click(avatar);
    expect(avatar).toHaveAttribute("aria-expanded", "true");
    const sheet = screen.getByRole("dialog", { name: "Điều hướng" });
    expect(within(sheet).getByRole("link", { name: "Hôm nay" })).toBeInTheDocument();
    expect(within(sheet).getByRole("button", { name: /Tài khoản demo/ })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(avatar).toHaveFocus();
    expect(avatar).toHaveAttribute("aria-expanded", "false");
  });

  it.each([
    ["/preview/year", "Năm nay"],
    ["/preview/life", "Cuộc đời"],
  ])("marks the separate planning route %s", (path, label) => {
    vi.mocked(usePathname).mockReturnValue(path);
    renderShell();
    const nav = screen.getByRole("navigation", { name: "Điều hướng nhanh" });
    expect(within(nav).getByRole("link", { name: label })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getAllByRole("link").filter((link) => link.hasAttribute("aria-current"))).toHaveLength(1);
  });

  it("both quick capture buttons open the shared add-task drawer without leaving the page", async () => {
    const user = userEvent.setup();
    renderShell();
    for (const button of screen.getAllByRole("button", { name: "Thêm việc" })) {
      await user.click(button);
      const drawer = screen.getByRole("dialog", { name: "Thêm việc" });
      expect(within(drawer).getByLabelText("Công việc mới")).toHaveFocus();
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog", { name: "Thêm việc" })).not.toBeInTheDocument();
    }
    expect(screen.getByRole("heading", { name: "Thành phần giao diện" })).toBeInTheDocument();
  });
});
