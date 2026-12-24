import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { StoreProvider } from "@/store/StoreProvider";
import { AuthForm } from "./AuthForm";

describe("AuthForm", () => {
  it("flags a bad email on the email field and keeps the value", async () => {
    const user = userEvent.setup();
    render(<StoreProvider initialDay="2026-12-23"><AuthForm mode="login" /></StoreProvider>);
    await user.type(screen.getByLabelText(/^Email/), "abc");
    await user.type(screen.getByLabelText(/^Mật khẩu/), "secret123{Enter}");
    const email = screen.getByLabelText(/^Email/);
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAccessibleDescription(/chưa đúng định dạng/);
    expect(email).toHaveValue("abc");
    expect(email).toHaveFocus();
  });

  it("flags mismatched confirmation, survives show/hide, and says nothing was sent when valid", async () => {
    const user = userEvent.setup();
    render(<StoreProvider initialDay="2026-12-23"><AuthForm mode="register" /></StoreProvider>);
    await user.type(screen.getByLabelText(/^Email/), "a@b.vn");
    await user.type(screen.getByLabelText(/^Mật khẩu/), "matkhau123");
    await user.type(screen.getByLabelText(/^Nhập lại/), "matkhau999");
    await user.click(screen.getAllByRole("button", { name: "Hiện mật khẩu" })[0]);
    expect(screen.getByLabelText(/^Mật khẩu/)).toHaveValue("matkhau123");
    await user.click(screen.getByRole("button", { name: "Tạo tài khoản" }));
    const confirm = screen.getByLabelText(/^Nhập lại/);
    expect(confirm).toHaveAttribute("aria-invalid", "true");
    expect(confirm).toHaveAccessibleDescription(/chưa khớp/);
    expect(screen.getByLabelText(/^Mật khẩu/)).toHaveValue("matkhau123");

    await user.clear(confirm);
    await user.type(confirm, "matkhau123{Enter}");
    expect(screen.getByText(/chưa nối dịch vụ xác thực/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Nhập lại/)).toHaveValue("");
  });

  it("drops the valid notice once the user edits again", async () => {
    const user = userEvent.setup();
    render(<StoreProvider initialDay="2026-12-23"><AuthForm mode="forgot-password" /></StoreProvider>);
    await user.type(screen.getByLabelText(/^Email/), "a@b.vn{Enter}");
    expect(screen.getByText(/Biểu mẫu hợp lệ/)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/^Email/), "@");
    expect(screen.queryByText(/Biểu mẫu hợp lệ/)).not.toBeInTheDocument();
  });
});
