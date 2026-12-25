import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import { StoreProvider } from "@/store/StoreProvider";
import { Toast } from "./Toast";
import { Late } from "./Late";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

it("opens what was asked for early once it arrives; without a network it says so and can be tried again", async () => {
  let up = false, arrive = () => {};
  const load = vi.fn(() => up ? new Promise<() => string>((resolve) => { arrive = () => resolve(() => "Biểu mẫu"); }) : Promise.reject(new TypeError("offline")));
  function Page() {
    const [open, setOpen] = useState(false);
    return <><button type="button" onClick={() => setOpen(true)}>Thêm</button><p>{open ? "mở" : "đóng"}</p><Late load={load} wanted={open} giveUp={() => setOpen(false)} props={{}} /></>;
  }
  const user = userEvent.setup();
  render(<StoreProvider initialDay="2026-12-23"><Page /><Toast /></StoreProvider>);
  await act(async () => {});
  expect(screen.getByRole("status")).toBeEmptyDOMElement(); // nobody asked yet
  await user.click(screen.getByRole("button", { name: "Thêm" }));
  expect(await screen.findByText(/Chưa tải được/)).toBeInTheDocument();
  expect(screen.getByText("đóng")).toBeInTheDocument();

  up = true;
  await user.click(screen.getByRole("button", { name: "Thêm" }));
  expect(screen.queryByText("Biểu mẫu")).not.toBeInTheDocument();
  await act(async () => arrive());
  expect(screen.getByText("Biểu mẫu")).toBeInTheDocument();
});
