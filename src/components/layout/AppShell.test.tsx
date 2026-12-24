import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SheetHost } from "@/components/sheets/SheetHost";
import { STORAGE_KEY } from "@/store/storage";
import { StoreProvider } from "@/store/StoreProvider";
import { Toast } from "./Toast";
import { AppShell } from "./AppShell";

import { usePathname } from "next/navigation";
vi.mock("next/navigation", () => ({ usePathname: vi.fn(() => "/preview/components"), useRouter: () => ({ push: vi.fn() }) }));
afterEach(() => {
  vi.mocked(usePathname).mockReturnValue("/preview/components");
  localStorage.clear();
});

function renderShell() {
  return render(<StoreProvider initialDay="2026-11-23">
    <AppShell breadcrumb={[{ label: "Bản xem thử", href: "/preview" }, { label: "Thành phần giao diện" }]}>
      <h1>Thành phần giao diện</h1>
      <button type="button">Nút trong trang</button>
    </AppShell>
  <SheetHost /><Toast />
  </StoreProvider>);
}

describe("AppShell", () => {
  it("has a skip link to main and marks the active route", () => {
    vi.mocked(usePathname).mockReturnValue("/preview/today");
    renderShell();
    expect(screen.getByRole("link", { name: "Bỏ qua điều hướng" })).toHaveAttribute("href", "#main");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main");
    const nav = screen.getByRole("navigation", { name: "Điều hướng chính" });
    expect(within(nav).queryByText("Tiện ích xem thử")).not.toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Hôm nay" })).toHaveAttribute("aria-current", "page");
    // Modules not built yet are not links.
    expect(within(nav).queryByRole("link", { name: /Công việc/ })).not.toBeInTheDocument();
    expect(within(nav).queryByText("Sắp có")).not.toBeInTheDocument();
  });

  it("drawer keeps focus inside, makes the page inert and closes after choosing a link", async () => {
    const user = userEvent.setup();
    renderShell();
    const menuButton = screen.getByRole("button", { name: "Mở menu cá nhân" });
    await user.click(menuButton);
    const drawer = screen.getByRole("dialog", { name: "Cá nhân" });

    for (let i = 0; i < 12; i += 1) {
      await user.tab();
      expect(drawer).toContainElement(document.activeElement as HTMLElement);
    }
    // Radix hides everything outside the modal from assistive tech.
    expect(screen.getByRole("button", { name: "Nút trong trang", hidden: true }).closest("[aria-hidden='true']")).not.toBeNull();

    // jsdom cannot follow links.
    document.addEventListener("click", (event) => event.preventDefault(), { once: true });
    await user.click(within(drawer).getAllByRole("link", { name: "Nhìn lại tuần" })[0]);
    expect(screen.queryByRole("dialog", { name: "Cá nhân" })).not.toBeInTheDocument();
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
      ["Năm nay", "/preview/year"], ["100 điều", "/preview/life"],
    ]);
    expect(within(mobile).getAllByRole("button").map((button) => button.textContent?.trim())).toEqual(["Thêm"]);
    expect(within(mobile).queryByText("Menu")).not.toBeInTheDocument();
    const avatar = screen.getByRole("button", { name: "Mở menu cá nhân" });
    await user.click(avatar);
    expect(avatar).toHaveAttribute("aria-expanded", "true");
    const sheet = screen.getByRole("dialog", { name: "Cá nhân" });
    expect(within(sheet).getByRole("link", { name: "Hôm nay" })).toBeInTheDocument();
    expect(within(sheet).queryByRole("button", { name: /Tài khoản demo/ })).not.toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(avatar).toHaveFocus();
    expect(avatar).toHaveAttribute("aria-expanded", "false");
  });

  it.each([
    ["/preview/year", "Năm nay"],
    ["/preview/life", "100 điều"],
  ])("marks the separate planning route %s", (path, label) => {
    vi.mocked(usePathname).mockReturnValue(path);
    renderShell();
    const nav = screen.getByRole("navigation", { name: "Điều hướng nhanh" });
    expect(within(nav).getByRole("link", { name: label })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getAllByRole("link").filter((link) => link.hasAttribute("aria-current"))).toHaveLength(1);
  });

  it("both add buttons open the shared sheet, add a task and return focus", async () => {
    const user = userEvent.setup();
    renderShell();
    for (const button of screen.getAllByRole("button", { name: "Thêm" })) {
      await user.click(button);
      const sheet = screen.getByRole("dialog", { name: "Thêm việc" });
      expect(within(sheet).getByLabelText("Tên việc")).toHaveFocus();
      await user.keyboard("{Escape}");
      expect(button).toHaveFocus();
    }
    await user.click(screen.getAllByRole("button", { name: "Thêm" })[0]);
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Thêm" }));
    expect(screen.getByRole("status")).toHaveTextContent("Viết ít nhất 2 ký tự");
    await user.type(screen.getByLabelText("Tên việc"), "Tưới cây{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent("Đã thêm “Tưới cây”.");
    expect(localStorage.getItem(STORAGE_KEY)).toContain("Tưới cây");
  });

  it("starting clean clears the sample and can be undone", async () => {
    const user = userEvent.setup();
    renderShell();
    await user.click(screen.getByRole("button", { name: "Mở menu cá nhân" }));
    await user.click(screen.getByRole("button", { name: "Xóa mẫu, bắt đầu của mình" }));
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toMatchObject({ sample: false, goals: [], tasks: [] });
    await user.click(screen.getByRole("button", { name: "Hoàn tác" }));
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).goals).toHaveLength(2);
  });

  it("three-level pages get a back link on the phone bar", () => {
    render(<StoreProvider initialDay="2026-11-23"><AppShell breadcrumb={[{ label: "Trang chủ", href: "/" }, { label: "Năm nay", href: "/preview/year" }, { label: "Mục tiêu" }]}>x</AppShell></StoreProvider>);
    expect(screen.getByRole("link", { name: "Về Năm nay" })).toHaveAttribute("href", "/preview/year");
  });
});
