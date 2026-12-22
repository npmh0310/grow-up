import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { LifeList } from "./LifeList";

describe("Cuộc đời", () => {
  it("adds a wish, records and undoes an experience, removes it and restores focus", async () => {
    const user = userEvent.setup();
    render(<LifeList />);
    const input = screen.getByLabelText("Điều mình muốn làm");
    expect(screen.getByText("Điều đầu tiên đang chờ bạn")).toBeInTheDocument();
    await user.type(input, "  Ngắm cực quang  ");
    await user.click(screen.getByRole("button", { name: "Thêm vào danh sách" }));
    expect(input).toHaveValue("");
    const checkbox = screen.getByRole("checkbox", { name: "Ngắm cực quang" });
    expect(screen.getByText("Đã trải nghiệm 0/1 điều")).toBeInTheDocument();
    await user.click(checkbox);
    expect(screen.getByText("Đã trải nghiệm 1/1 điều")).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Ngắm cực quang" }));
    expect(screen.getByText("Đã trải nghiệm 0/1 điều")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Xóa: Ngắm cực quang" }));
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.getByText("Điều đầu tiên đang chờ bạn")).toBeInTheDocument();
    expect(input).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Hoàn tác" }));
    expect(screen.getByRole("checkbox", { name: "Ngắm cực quang" })).not.toBeChecked();
  });

  it("rejects empty, too short and too long entries without discarding the draft", async () => {
    const user = userEvent.setup();
    render(<LifeList />);
    const input = screen.getByLabelText("Điều mình muốn làm");
    for (const title of ["", "a", "x".repeat(161)]) {
      fireEvent.change(input, { target: { value: title } });
      await user.click(screen.getByRole("button", { name: "Thêm vào danh sách" }));
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input).toHaveValue(title);
      expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    }
  });
});
