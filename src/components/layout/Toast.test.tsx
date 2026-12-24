import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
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

it("offers a reload only once another release is live", async () => {
  vi.stubEnv("NEXT_PUBLIC_BUILD", "a");
  const live = vi.fn().mockResolvedValueOnce(Response.json({ build: "a" })).mockResolvedValue(Response.json({ build: "b" }));
  vi.stubGlobal("fetch", live);
  render(<StoreProvider initialDay="2026-12-23"><Toast /></StoreProvider>);
  await vi.waitFor(() => expect(live).toHaveBeenCalledTimes(1));
  expect(screen.queryByRole("button", { name: "Tải lại" })).not.toBeInTheDocument();
  fireEvent(document, new Event("visibilitychange"));
  expect(await screen.findByRole("button", { name: "Tải lại" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Để sau" }));
  expect(screen.queryByText("Có bản mới")).not.toBeInTheDocument();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
