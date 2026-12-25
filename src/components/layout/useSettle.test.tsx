import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useSettle } from "./useSettle";

const scroll = vi.fn();
const Page = () => { useSettle(); return <><input aria-label="Một" /><input aria-label="Hai" /></>; };
beforeEach(() => { vi.useFakeTimers(); scroll.mockClear(); vi.stubGlobal("scrollTo", scroll); vi.stubGlobal("CSS", { supports: () => true }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); document.body.removeAttribute("data-scroll-locked"); });

it("nudges the page once the keyboard is gone, after an open sheet has closed", () => {
  render(<Page />);
  screen.getByLabelText("Một").focus();
  screen.getByLabelText("Hai").focus();
  vi.advanceTimersByTime(1000);
  expect(scroll).not.toHaveBeenCalled();
  document.body.setAttribute("data-scroll-locked", "1");
  screen.getByLabelText("Hai").blur();
  vi.advanceTimersByTime(1000);
  expect(scroll).not.toHaveBeenCalled();
  document.body.removeAttribute("data-scroll-locked");
  vi.advanceTimersByTime(1000);
  expect(scroll.mock.calls).toEqual([[0, 1], [0, 0]]);
  expect(document.body.style.paddingBottom).toBe("");
});

it("leaves other browsers alone", () => {
  vi.stubGlobal("CSS", { supports: () => false });
  render(<Page />);
  fireEvent.focusOut(screen.getByLabelText("Một"));
  vi.advanceTimersByTime(1000);
  expect(scroll).not.toHaveBeenCalled();
});
