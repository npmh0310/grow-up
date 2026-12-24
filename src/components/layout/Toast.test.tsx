import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { StoreProvider, useStore } from "@/store/StoreProvider";
import { Toast } from "./Toast";

function Notify() {
  const { notify } = useStore();
  return <button onClick={() => notify("Đã lưu")}>báo</button>;
}

it("closes on a swipe up, not on a small move", () => {
  render(<StoreProvider initialDay="2026-12-23"><Notify /><Toast /></StoreProvider>);
  fireEvent.click(screen.getByText("báo"));
  const toast = screen.getByText("Đã lưu").parentElement!;
  fireEvent.pointerDown(toast, { clientY: 50 });
  fireEvent.pointerMove(toast, { clientY: 45 });
  expect(screen.getByText("Đã lưu")).toBeInTheDocument();
  fireEvent.pointerMove(toast, { clientY: 20 });
  expect(screen.queryByText("Đã lưu")).not.toBeInTheDocument();
});
