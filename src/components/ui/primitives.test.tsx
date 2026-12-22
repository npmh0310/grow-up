import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Button,
  Dialog,
  DialogClose,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Input,
} from "./index";

describe("Button", () => {
  it("ignores clicks while loading and stays focusable", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Lưu</Button>);
    await user.click(screen.getByRole("button", { name: "Lưu" }));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button onClick={onClick} loading loadingLabel="Đang lưu…">
        Lưu
      </Button>,
    );
    const busy = screen.getByRole("button", { name: "Đang lưu…" });
    expect(busy).toHaveAttribute("aria-busy", "true");
    await user.click(busy);
    await user.click(busy);
    expect(onClick).toHaveBeenCalledTimes(1);
    busy.focus();
    expect(busy).toHaveFocus();
  });
});

describe("Input", () => {
  it("wires label, hint and error and keeps the typed value", async () => {
    const user = userEvent.setup();
    render(<Input label="Email" hint="Dùng email bạn hay đọc." error="Email chưa đúng định dạng." defaultValue="a@b" />);
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Dùng email bạn hay đọc. Email chưa đúng định dạng.");
    await user.type(input, ".vn");
    expect(input).toHaveValue("a@b.vn");
  });
});

describe("Dialog", () => {
  it("traps focus, closes on Escape and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Nền</button>
        <Dialog
          trigger={<button type="button">Mở</button>}
          title="Đổi tên"
          footer={
            <DialogClose asChild>
              <button type="button">Hủy</button>
            </DialogClose>
          }
        >
          <Input label="Tên" />
        </Dialog>
      </>,
    );
    const trigger = screen.getByRole("button", { name: "Mở" });
    await user.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Đổi tên" });
    expect(dialog).toContainElement(document.activeElement as HTMLElement);

    for (let i = 0; i < 6; i += 1) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("does not close on Escape when not dismissible", async () => {
    const user = userEvent.setup();
    function Dirty() {
      const [open, setOpen] = useState(true);
      return (
        <Dialog open={open} onOpenChange={setOpen} title="Có thay đổi" dismissible={false}>
          <button type="button" onClick={() => setOpen(false)}>
            Bỏ thay đổi
          </button>
        </Dialog>
      );
    }
    render(<Dirty />);
    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Bỏ thay đổi" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("DropdownMenu", () => {
  it("opens with the keyboard, skips disabled items and returns focus", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button">Thao tác</button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem disabled>Khóa</DropdownMenuItem>
          <DropdownMenuItem onSelect={onSelect}>Sửa</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    const trigger = screen.getByRole("button", { name: "Thao tác" });
    trigger.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Sửa" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
